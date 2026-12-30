import {
  attribute,
  Fn,
  fract,
  If,
  mix,
  mx_noise_float,
  positionGeometry,
  select,
  smoothstep,
  vec3,
} from 'three/tsl';
import { type Node, SkinnedMesh, Vector3 } from 'three/webgpu';
import { createPaint, type Model } from '../../shared/model.ts';
import { woodTone } from '../../shared/wood.ts';

type Value = Node<'float'>;
type Place = Node<'vec3'>;

/** In the file these numbers stand in the place of the roughness, as parts of 255. Wood has its fibres along X, Y or Z. */
const KINDS = { sand: 226, woodX: 230, woodY: 233, woodZ: 236, woven: 251 };
/** Sand has spots and grains: how many in a meter, and how much brighter or darker they are. */
const SAND = { spots: 3, uneven: 0.16, grains: 34, rough: 0.22 };
/** How much of the wood one sees under the paint of the model. */
const FIBRES = 0.75;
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
    If(is(KINDS.woven), () => {
      const wool = stitch(place.x.div(WOOL.wide), place.z.sub(place.y).div(WOOL.high));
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

/** Makes a model of wood, wool and sand instead of paint. The pattern stays where it is on every part, however it moves. */
export function dress({ view }: Model): void {
  view.traverse((part) => {
    if (!(part instanceof SkinnedMesh)) return;
    // The first bone stands at the zero point and knows how large the small numbers of the file are.
    const [toBone] = part.skeleton.boneInverses;
    if (!toBone) return;
    const size = new Vector3().setFromMatrixScale(toBone);
    const middle = new Vector3().setFromMatrixPosition(toBone);
    const place = positionGeometry.mul(vec3(...size.toArray())).add(vec3(...middle.toArray()));
    part.material = createPaint(createPattern(place));
  });
}
