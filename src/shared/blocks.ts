import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BoxGeometry,
  Color,
  Float32BufferAttribute,
  Mesh,
  MeshStandardNodeMaterial,
} from 'three/webgpu';
import { clearUp } from './seeThrough.ts';

type Triple = readonly [x: number, y: number, z: number];

/** A plain box. `at` is the middle of its lower side. */
export interface Block {
  readonly size: Triple;
  readonly at: Triple;
  readonly colour: number;
  /** Turned around its own middle, in radians. */
  readonly turn?: Triple;
}

const material = clearUp(new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.9 }));

function shape({ size, at, colour, turn = [0, 0, 0] }: Block): BoxGeometry {
  const box = new BoxGeometry(...size);
  const [x, y, z] = at;
  box.rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]);
  box.translate(x, y + size[1] / 2, z);
  const { r, g, b } = new Color(colour);
  const count = box.getAttribute('position').count;
  const colours = Array.from({ length: count }, () => [r, g, b]).flat();
  return box.setAttribute('color', new Float32BufferAttribute(colours, 3));
}

/** Many boxes in one mesh, so that they cost only one draw call. */
export function buildBlocks(blocks: readonly Block[]): Mesh {
  const shapes = blocks.map(shape);
  const mesh = new Mesh(mergeGeometries(shapes), material);
  for (const one of shapes) one.dispose();
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** The same blocks on the left and on the right. */
export const pair = (blocks: readonly Block[]): Block[] =>
  blocks.flatMap((block) => {
    const [x, y, z] = block.at;
    const [a, b, c] = block.turn ?? [0, 0, 0];
    return [block, { ...block, at: [-x, y, z], turn: [a, -b, -c] }];
  });
