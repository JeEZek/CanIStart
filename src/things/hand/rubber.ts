import {
  attribute,
  cross,
  float,
  int,
  mix,
  normalGeometry,
  positionGeometry,
  transformNormalToView,
  uniformArray,
  varying,
} from 'three/tsl';
import {
  BufferAttribute,
  type BufferGeometry,
  Mesh,
  MeshStandardNodeMaterial,
  Vector4,
} from 'three/webgpu';
import { glue, woodColour, woodRoughness } from '../../shared/wood.ts';

/**
 * A finger follows a curve that starts at `root` in the direction of `bow` and ends at `tip`.
 * The fourth number of `bow` says how thin it is in its middle.
 */
export interface Curve {
  readonly root: Vector4;
  readonly bow: Vector4;
  readonly tip: Vector4;
}

const POINTS = 3;

/** The graphics card bends them, so a finger that stretches costs no more than one that stands still. */
function createRubber(points: Vector4[]): MeshStandardNodeMaterial {
  // Which finger it is and how high its shape is.
  const made = attribute<'vec2'>('finger', 'vec2');
  const all = uniformArray<'vec4'>(points, 'vec4');
  const at = (i: number) => all.element(int(made.x).mul(POINTS).add(i));
  const root = at(0).xyz;
  const bow = at(1).xyz;
  const tip = at(2).xyz;
  const { x, y, z } = positionGeometry;

  const part = y.div(made.y).clamp(0, 1);
  const rest = float(1).sub(part);
  // The third point of the curve lies in the middle between the second one and the tip.
  const last = bow.add(tip).mul(0.5);
  const middle = root
    .mul(rest.pow3())
    .add(bow.mul(rest.mul(rest).mul(part).mul(3)))
    .add(last.mul(rest.mul(part).mul(part).mul(3)))
    .add(tip.mul(part.pow3()));
  const along = bow
    .sub(root)
    .mul(rest.mul(rest))
    .add(last.sub(bow).mul(rest.mul(part).mul(2)))
    .add(tip.sub(last).mul(part.mul(part)))
    .normalize();
  // The curve is flat, so this points out of it everywhere and never turns over.
  const across = cross(bow.sub(root), tip.sub(root)).normalize();
  const out = cross(across, along);
  const wide = mix(float(1), at(1).w, part.mul(Math.PI).sin());
  const turned = (right: typeof x, up: typeof x, near: typeof x) =>
    across.mul(right).add(along.mul(up)).add(out.mul(near));

  const material = new MeshStandardNodeMaterial();
  material.colorNode = woodColour;
  material.roughnessNode = woodRoughness;
  material.positionNode = middle.add(turned(x.mul(wide), y.sub(part.mul(made.y)), z.mul(wide)));
  const { x: nx, y: ny, z: nz } = normalGeometry;
  material.normalNode = transformNormalToView(varying(turned(nx, ny, nz)).normalize());
  return material;
}

interface RubberFingers {
  readonly view: Mesh;
  /** Whoever changes these numbers bends the finger. */
  readonly curves: readonly Curve[];
}

/** Straight fingers of different lengths as one mesh. Each of them follows its own curve. */
export function createRubberFingers(fingers: readonly BufferGeometry[]): RubberFingers {
  const curves = fingers.map(() => ({
    root: new Vector4(),
    bow: new Vector4(),
    tip: new Vector4(),
  }));
  const shapes = fingers.map((shape, i) => {
    shape.computeBoundingBox();
    // A little shorter than its parts. Stretched with their length it would not reach his hands.
    const high = shape.boundingBox?.max.y ?? 1;
    const count = shape.getAttribute('position').count;
    const made = new Float32Array(count * 2);
    for (let k = 0; k < count; k++) made.set([i, high], k * 2);
    return shape.setAttribute('finger', new BufferAttribute(made, 2));
  });
  const points = curves.flatMap(({ root, bow, tip }) => [root, bow, tip]);
  const view = new Mesh(glue(shapes), createRubber(points));
  view.castShadow = view.receiveShadow = true;
  // They fly far away from their first place.
  view.frustumCulled = false;
  return { view, curves };
}
