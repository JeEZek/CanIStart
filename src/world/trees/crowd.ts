import {
  type BufferGeometry,
  type Color,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  type InstancedBufferGeometry,
  InstancedMesh,
  type Material,
  Mesh,
} from 'three/webgpu';
import type { Pose } from './tree.ts';

/** What bends in the wind only leans if it is flat. This much, and its top comes to the same place. */
const LEANS = 1.6;

/** Trees of the same shape that are drawn at once. In every frame it is filled again. */
export interface Crowd {
  readonly mesh: Mesh;
  clear(): void;
  /** `share` from 0 to 1 says how much of it one sees while it changes. At 0 a flat tree still throws its shadow. */
  add(pose: Pose, colour: Color, turn: number, share: number): void;
  /** Sends the trees to the graphics card. */
  finish(): void;
}

const createRow = (most: number, size: number) =>
  new InstancedBufferAttribute(new Float32Array(most * size), size).setUsage(DynamicDrawUsage);

/** Trees that are built of cards. */
export function createCrowd(shape: BufferGeometry, material: Material, most: number): Crowd {
  const mesh = new InstancedMesh(shape, material, most);
  const bow = createRow(most, 2);
  const tint = createRow(most, 4);
  shape.setAttribute('bow', bow).setAttribute('tint', tint);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.receiveShadow = true;
  // Somebody else has already chosen the trees that one can see.
  mesh.frustumCulled = false;
  return {
    mesh,
    clear() {
      mesh.count = 0;
    },
    add({ place, bowX, bowZ }, colour, _, share) {
      const i = mesh.count++;
      mesh.setMatrixAt(i, place);
      bow.setXY(i, bowX, bowZ);
      tint.setXYZW(i, colour.r, colour.g, colour.b, share);
    },
    finish() {
      mesh.visible = mesh.count > 0;
      for (const one of [mesh.instanceMatrix, bow, tint]) one.needsUpdate = true;
    },
  };
}

/** Flat trees with a picture on them. They also throw the shadows of all other trees. */
export function createFlatCrowd(
  piece: InstancedBufferGeometry,
  material: Material,
  most: number,
): Crowd {
  const foot = createRow(most, 4);
  const up = createRow(most, 4);
  const tint = createRow(most, 4);
  piece.setAttribute('foot', foot).setAttribute('up', up).setAttribute('tint', tint);
  const mesh = new Mesh(piece, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return {
    mesh,
    clear() {
      piece.instanceCount = 0;
    },
    add({ foot: at, up: { x, y, z }, wide, bowX, bowZ }, colour, turn, share) {
      const i = piece.instanceCount++;
      foot.setXYZW(i, at.x, at.y, at.z, share);
      up.setXYZW(i, x + bowX * LEANS, y, z + bowZ * LEANS, wide);
      tint.setXYZW(i, colour.r, colour.g, colour.b, turn);
    },
    finish() {
      mesh.visible = piece.instanceCount > 0;
      for (const one of [foot, up, tint]) one.needsUpdate = true;
    },
  };
}
