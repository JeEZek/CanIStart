import {
  attribute,
  cos,
  cross,
  int,
  mix,
  normalGeometry,
  positionGeometry,
  sin,
  transformNormalToView,
  uniformArray,
  varying,
  vec3,
} from 'three/tsl';
import {
  BufferAttribute,
  BufferGeometry,
  Mesh,
  MeshStandardNodeMaterial,
  Vector4,
} from 'three/webgpu';
import { glue } from '../../shared/wood.ts';
import { HALF } from './fish.ts';

/**
 * A slice follows a curve that begins at its tail in the direction of `bow` and ends at its nose.
 * The fourth numbers say where it looks, seen from above, how far it has rolled over, and how large it is.
 */
export interface Curve {
  readonly tail: Vector4;
  readonly bow: Vector4;
  readonly nose: Vector4;
}

const POINTS = 3;
const LONG = HALF * 2;
/** Where it is stretched it gets thin, but never like paper, and where it is pushed together it gets thick. */
const THICK = { least: 0.5, most: 1.25 };

/** The graphics card bends them, so a slice that somebody stretches costs no more than one that floats. */
function createFlesh(points: Vector4[]): MeshStandardNodeMaterial {
  const all = uniformArray<'vec4'>(points, 'vec4');
  const first = int(attribute<'float'>('slice', 'float')).mul(POINTS);
  const [tail, bow, nose] = [
    all.element(first),
    all.element(first.add(1)),
    all.element(first.add(2)),
  ];
  const { x, y, z } = positionGeometry;
  const part = z.div(LONG).add(0.5).clamp(0, 1);
  const rest = part.oneMinus();
  const middle = tail.xyz
    .mul(rest.mul(rest))
    .add(bow.xyz.mul(rest.mul(part).mul(2)))
    .add(nose.xyz.mul(part.mul(part)));
  const way = bow.xyz.sub(tail.xyz).mul(rest).add(nose.xyz.sub(bow.xyz).mul(part)).mul(2);
  const long = way.length();
  const along = way.div(long);

  // At every point of the curve the slice has a right side and an upper side. First as if it lay flat, then rolled over.
  const level = vec3(cos(tail.w), 0, sin(tail.w).negate());
  const over = cross(along, level).normalize();
  const beside = cross(over, along);
  const [turned, rolled] = [cos(bow.w), sin(bow.w)];
  const right = beside.mul(turned).add(over.mul(rolled));
  const up = over.mul(turned).sub(beside.mul(rolled));

  const size = nose.w;
  const thick = long.div(LONG).inverseSqrt().clamp(THICK.least, THICK.most).mul(size);
  const beyond = z.sub(part.sub(0.5).mul(LONG)).mul(size);
  const material = new MeshStandardNodeMaterial();
  const colour = attribute<'vec4'>('color', 'vec4');
  material.colorNode = colour.rgb.mul(colour.rgb);
  material.roughnessNode = colour.a;
  const place = middle
    .add(right.mul(x.mul(thick)))
    .add(up.mul(y.mul(thick)))
    .add(along.mul(beyond));
  // Without a size all of it is one point. Otherwise a thin line would stay.
  material.positionNode = mix(tail.xyz, place, size.sign());
  const { x: nx, y: ny, z: nz } = normalGeometry;
  const normal = right.mul(nx).add(up.mul(ny)).add(along.mul(nz));
  material.normalNode = transformNormalToView(varying(normal).normalize());
  return material;
}

/** Every corner knows to which slice it belongs. The small numbers of the file become ordinary ones, so that all slices can be glued. */
function mark(shape: BufferGeometry, slice: number): BufferGeometry {
  const marked = new BufferGeometry().setIndex(shape.index);
  for (const [name, size] of Object.entries({ position: 3, normal: 3, color: 4 })) {
    const from = shape.getAttribute(name);
    const numbers = Array.from({ length: from.count * size }, (_, i) =>
      from.getComponent(Math.floor(i / size), i % size),
    );
    marked.setAttribute(name, new BufferAttribute(new Float32Array(numbers), size));
  }
  const all = new Float32Array(shape.getAttribute('position').count).fill(slice);
  return marked.setAttribute('slice', new BufferAttribute(all, 1));
}

interface Slices {
  readonly view: Mesh;
  /** Whoever changes these numbers bends the slices. */
  readonly curves: readonly Curve[];
}

/** Slices that look along Z, as one mesh. Each of them follows its own curve. */
export function createSlices(shapes: readonly BufferGeometry[]): Slices {
  const curves = shapes.map(() => ({
    tail: new Vector4(),
    bow: new Vector4(),
    nose: new Vector4(),
  }));
  const points = curves.flatMap(({ tail, bow, nose }) => [tail, bow, nose]);
  const view = new Mesh(glue(shapes.map(mark)), createFlesh(points));
  view.castShadow = view.receiveShadow = true;
  // They swim and fly far away from their first place.
  view.frustumCulled = false;
  return { view, curves };
}
