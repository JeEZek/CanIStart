import {
  attribute,
  cross,
  int,
  normalGeometry,
  positionGeometry,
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
  type Node,
  Vector4,
} from 'three/webgpu';
import { glue } from '../../shared/wood.ts';

/** Where a slice is and how it is turned. */
export interface Place {
  /** The fourth number says how far its middle is bent up. */
  readonly at: Vector4;
  /** A quaternion. With 0 everywhere the whole slice is one point, so nobody sees it. */
  readonly turn: Vector4;
}

/** The graphics card moves and bends them, so all of them can be one mesh. */
function createFlesh(numbers: Vector4[]): MeshStandardNodeMaterial {
  const all = uniformArray<'vec4'>(numbers, 'vec4');
  const first = int(attribute<'float'>('slice', 'float')).mul(2);
  const [at, turn] = [all.element(first), all.element(first.add(1))];
  const [axis, w] = [turn.xyz, turn.w];
  const lay = (one: Node<'vec3'>) =>
    one
      .mul(w.mul(w).sub(axis.dot(axis)))
      .add(axis.mul(axis.dot(one).mul(2)))
      .add(cross(axis, one).mul(w.mul(2)));

  // A slice is 1 long. Its two ends stay where they are.
  const { x, y, z } = positionGeometry;
  const bent = y.add(at.w.mul(z.mul(z).mul(4).oneMinus()));
  const { x: nx, y: ny, z: nz } = normalGeometry;
  const slope = at.w.mul(z).mul(8);
  const normal = vec3(nx, ny, nz.add(ny.mul(slope)));

  const material = new MeshStandardNodeMaterial();
  const colour = attribute<'vec4'>('color', 'vec4');
  material.colorNode = colour.rgb.mul(colour.rgb);
  material.roughnessNode = colour.a;
  material.positionNode = at.xyz.add(lay(vec3(x, bent, z)));
  material.normalNode = transformNormalToView(varying(lay(normal)).normalize());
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
  /** Whoever changes these numbers moves the slices. */
  readonly places: readonly Place[];
}

/** Slices that look along Z, as one mesh. */
export function createSlices(shapes: readonly BufferGeometry[]): Slices {
  const places = shapes.map(() => ({ at: new Vector4(), turn: new Vector4() }));
  const material = createFlesh(places.flatMap(({ at, turn }) => [at, turn]));
  const view = new Mesh(glue(shapes.map(mark)), material);
  view.castShadow = view.receiveShadow = true;
  return { view, places };
}
