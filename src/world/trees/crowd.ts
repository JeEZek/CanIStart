import {
  type BufferGeometry,
  type Color,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  type Material,
  type Matrix4,
} from 'three/webgpu';

/** Trees of the same shape that are drawn at once. In every frame it is filled again. */
export interface Crowd {
  readonly mesh: InstancedMesh;
  clear(): void;
  add(place: Matrix4, colour: Color): void;
  /** Sends the trees to the graphics card. */
  finish(): void;
}

export function createCrowd(shape: BufferGeometry, material: Material, most: number): Crowd {
  const mesh = new InstancedMesh(shape, material, most);
  const tint = new InstancedBufferAttribute(new Float32Array(most * 3), 3);
  shape.setAttribute('tint', tint);
  const changing = [mesh.instanceMatrix, tint];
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
    add(place, colour) {
      const i = mesh.count++;
      mesh.setMatrixAt(i, place);
      tint.setXYZ(i, colour.r, colour.g, colour.b);
    },
    finish() {
      mesh.visible = mesh.count > 0;
      for (const one of changing) one.needsUpdate = true;
    },
  };
}
