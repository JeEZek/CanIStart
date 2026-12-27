import {
  type BufferGeometry,
  type Color,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  type Material,
} from 'three/webgpu';
import type { Pose } from './tree.ts';

/** Trees of the same shape that are drawn at once. In every frame it is filled again. */
export interface Crowd {
  readonly mesh: InstancedMesh;
  clear(): void;
  add(pose: Pose, colour: Color): void;
  /** Sends the trees to the graphics card. */
  finish(): void;
}

export function createCrowd(shape: BufferGeometry, material: Material, most: number): Crowd {
  const mesh = new InstancedMesh(shape, material, most);
  const foot = new InstancedBufferAttribute(new Float32Array(most * 3), 3);
  const bow = new InstancedBufferAttribute(new Float32Array(most * 2), 2);
  const tint = new InstancedBufferAttribute(new Float32Array(most * 3), 3);
  shape.setAttribute('foot', foot).setAttribute('bow', bow).setAttribute('tint', tint);
  const changing = [mesh.instanceMatrix, foot, bow, tint];
  for (const one of changing) one.setUsage(DynamicDrawUsage);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  // Somebody else has already chosen the trees that one can see.
  mesh.frustumCulled = false;
  mesh.count = 0;
  return {
    mesh,
    clear() {
      mesh.count = 0;
    },
    add({ place, foot: at, bowX, bowZ }, colour) {
      const i = mesh.count++;
      mesh.setMatrixAt(i, place);
      foot.setXYZ(i, at.x, at.y, at.z);
      bow.setXY(i, bowX, bowZ);
      tint.setXYZ(i, colour.r, colour.g, colour.b);
    },
    finish() {
      mesh.visible = mesh.count > 0;
      for (const one of changing) one.needsUpdate = true;
    },
  };
}
