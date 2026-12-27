import { DynamicDrawUsage, InstancedMesh, type Matrix4, type Mesh } from 'three/webgpu';

/** Trees of the same shape that are drawn at once. In every frame it is filled again. */
export interface Crowd {
  readonly mesh: InstancedMesh;
  clear(): void;
  add(place: Matrix4): void;
  /** Sends the trees to the graphics card. */
  finish(): void;
}

export function createCrowd({ geometry, material }: Mesh, most: number): Crowd {
  const mesh = new InstancedMesh(geometry, material, most);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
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
    add(place) {
      mesh.setMatrixAt(mesh.count++, place);
    },
    finish() {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
