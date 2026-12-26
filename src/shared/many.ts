import { InstancedMesh, type Mesh } from 'three/webgpu';

/** The same thing many times in one mesh, so that all of them cost only one draw call. */
export function repeat({ geometry, material }: Mesh, count: number): InstancedMesh {
  const all = new InstancedMesh(geometry, material, count);
  all.castShadow = true;
  all.receiveShadow = true;
  // They stand and move everywhere, their common border would be wrong.
  all.frustumCulled = false;
  return all;
}
