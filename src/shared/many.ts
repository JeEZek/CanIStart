import { InstancedMesh, type Matrix4, type Mesh } from 'three/webgpu';

/** The same thing many times in one mesh, so that all of them cost only one draw call. */
export function repeat({ geometry, material }: Mesh, count: number): InstancedMesh {
  const all = new InstancedMesh(geometry, material, count);
  all.castShadow = true;
  all.receiveShadow = true;
  // They stand and move everywhere, their common border would be wrong.
  all.frustumCulled = false;
  return all;
}

export interface Crowd {
  readonly view: InstancedMesh;
  /** Before every picture: nobody is there. */
  clear(): void;
  add(place: Matrix4): void;
}

/** The same thing sometimes more often and sometimes less, for example fillets that become fish. Who is not there costs nothing. */
export function createCrowd(one: Mesh, most: number): Crowd {
  const view = repeat(one, most);
  const clear = () => {
    view.count = 0;
    view.visible = false;
  };
  clear();
  return {
    view,
    clear,
    add(place) {
      view.setMatrixAt(view.count++, place);
      view.visible = true;
      view.instanceMatrix.needsUpdate = true;
    },
  };
}
