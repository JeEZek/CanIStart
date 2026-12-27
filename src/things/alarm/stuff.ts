import {
  atan,
  attribute,
  Fn,
  fract,
  If,
  mix,
  mx_noise_float,
  output,
  positionGeometry,
  select,
  smoothstep,
  vec3,
} from 'three/tsl';
import {
  Mesh,
  type MeshStandardNodeMaterial,
  type Node,
  type Object3D,
  SkinnedMesh,
  Vector3,
} from 'three/webgpu';
import { createPaint } from '../../shared/model.ts';
import { woodTone } from '../../shared/wood.ts';

type Value = Node<'float'>;
type Place = Node<'vec3'>;

/** In the file these numbers stand in the place of the roughness, as parts of 255. Wood has its fibres along X, Y or Z. */
const KINDS = {
  handle: 183,
  sand: 226,
  woodX: 230,
  woodY: 233,
  woodZ: 236,
  rope: 245,
  knitted: 248,
  woven: 251,
};
/** Sand has spots and grains: how many in a meter, and how much brighter or darker they are. */
const SAND = { spots: 3, uneven: 0.16, grains: 34, rough: 0.22 };
/** How much of the wood one sees under the paint of the model. */
const FIBRES = 0.75;
/** Here the sock hangs in the file. */
const SOCK = new Vector3(-0.6, 2.6, 3.6);
/** Stitches: how many go around the leg and around the foot, how high a row is, and where the middle of the foot is. */
const KNIT = { leg: 34, foot: 26, row: 0.066, middle: -1.33 };
/** The line from the instep to the heel where the foot begins: a point and the direction of the foot. */
const HEEL = { x: 0.47, y: -1, right: 0.478, up: -0.879 };
/** One stitch of the blankets. */
const WOOL = { wide: 0.075, high: 0.07 };
/** The valleys between the stitches are dark. From far away, where a stitch is only so many pixels, one sees `calm`. */
const DEPTH = { valley: 0.42, top: 1.16, calm: 0.88, near: 0.016, far: 0.04 };

/** Stitches like small V in columns. `across` counts the columns and `up` the rows. 0 is a valley, 1 the top of the wool. */
function stitch(across: Value, up: Value): Value {
  const aside = fract(across).sub(0.5).abs();
  const row = fract(up.add(aside.mul(1.4)));
  const long = row.mul(Math.PI).sin();
  const wide = aside.mul(Math.PI * 2).sin();
  return long.mul(wide).max(0).sqrt();
}

/** The stitches of the sock run around its leg and around its foot. They meet at the heel. */
function knit(place: Place): Value {
  const { leg, foot, row, middle } = KNIT;
  const [x, y, z] = [place.x.sub(SOCK.x), place.y.sub(SOCK.y), place.z.sub(SOCK.z)];
  const isFoot = x.sub(HEEL.x).mul(HEEL.right).add(y.sub(HEEL.y).mul(HEEL.up));
  const part = 1 / (Math.PI * 2);
  return select(
    isFoot.greaterThan(0),
    stitch(atan(z, y.sub(middle)).mul(foot * part), x.div(row)),
    stitch(atan(z, x).mul(leg * part), y.div(row)),
  );
}

const kind = attribute<'vec4'>('color', 'vec4').a.mul(255);
const is = (one: number) => kind.sub(one).abs().lessThan(1);

/** What the material does to the colour at this place of the file. */
function createPattern(place: Place): Node<'vec3'> {
  const along = select(is(KINDS.woodX), place.x, select(is(KINDS.woodY), place.y, place.z));
  const across = select(
    is(KINDS.woodX),
    place.z.mul(0.6).add(place.y.mul(0.8)),
    select(
      is(KINDS.woodY),
      place.x.mul(0.8).add(place.z.mul(0.6)),
      place.x.mul(0.6).add(place.y.mul(0.8)),
    ),
  );
  const { valley, top, calm, near, far } = DEPTH;
  return Fn(() => {
    // The graphics card wants to know these two everywhere, also where there is neither wood nor wool.
    const wood = mix(vec3(1), woodTone(across, along), FIBRES).toVar();
    const isNear = smoothstep(near, far, place.fwidth().length()).oneMinus().toVar();
    const pattern = vec3(1).toVar();
    If(kind.greaterThan(KINDS.knitted - 1), () => {
      const blanket = stitch(place.x.div(WOOL.wide), place.z.sub(place.y).div(WOOL.high));
      const wool = select(is(KINDS.knitted), knit(place), blanket);
      pattern.assign(vec3(mix(calm, mix(valley, top, wool), isNear)));
    })
      .ElseIf(kind.greaterThan(KINDS.woodX - 1).and(kind.lessThan(KINDS.woodZ + 1)), () => {
        pattern.assign(wood);
      })
      .ElseIf(is(KINDS.sand), () => {
        const spots = mx_noise_float(place.mul(SAND.spots)).mul(SAND.uneven);
        const grains = mx_noise_float(place.mul(SAND.grains)).mul(SAND.rough).mul(isNear);
        pattern.assign(vec3(spots.add(grains).add(1)));
      });
    return pattern;
  })();
}

/** One sees through everything that hides him, but not through what he holds in his hands. */
function keepRope(paint: MeshStandardNodeMaterial): MeshStandardNodeMaterial {
  const isHeld = is(KINDS.rope).or(is(KINDS.handle));
  paint.outputNode = select(isHeld, output, paint.outputNode as Node<'vec4'>);
  return paint;
}

/** Gives a mesh fibres and stitches. They stay where they are on every part, however it moves. */
function dress(mesh: Mesh): void {
  const size = new Vector3(1, 1, 1);
  const middle = new Vector3();
  if (mesh instanceof SkinnedMesh) {
    // The first bone stands at the zero point and knows how large the small numbers of the file are.
    const [toBone] = mesh.skeleton.boneInverses;
    if (toBone) {
      size.setFromMatrixScale(toBone);
      middle.setFromMatrixPosition(toBone);
    }
  }
  const place = positionGeometry.mul(vec3(...size.toArray())).add(vec3(...middle.toArray()));
  mesh.material = keepRope(createPaint(createPattern(place)));
}

/** Makes everything in this view of wood, wool and brass instead of paint. */
export function dressAll(view: Object3D): void {
  view.traverse((part) => {
    if (part instanceof Mesh) dress(part);
  });
}
