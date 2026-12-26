import { Group, InstancedMesh, Matrix4, type Mesh, type Object3D } from 'three/webgpu';

const NOWHERE = new Matrix4().makeScale(0, 0, 0);

/** The same thing many times in one mesh, so that all of them cost only one draw call. */
export function repeat({ geometry, material }: Mesh, count: number): InstancedMesh {
  const all = new InstancedMesh(geometry, material, count);
  all.castShadow = true;
  all.receiveShadow = true;
  // They stand and move everywhere, their common border would be wrong.
  all.frustumCulled = false;
  return all;
}

export interface Changing {
  readonly view: Group;
  /** Shows number `i` like `place`: still wrong or already right. */
  show(i: number, place: Object3D, isRight: boolean): void;
}

/** Many equal things that are repaired one by one, for example fillets that become fish. */
export function createChanging(wrong: Mesh, right: Mesh, count: number): Changing {
  const before = repeat(wrong, count);
  const after = repeat(right, count);
  const view = new Group();
  view.add(before, after);
  return {
    view,
    show(i, place, isRight) {
      place.updateMatrix();
      before.setMatrixAt(i, isRight ? NOWHERE : place.matrix);
      after.setMatrixAt(i, isRight ? place.matrix : NOWHERE);
      before.instanceMatrix.needsUpdate = true;
      after.instanceMatrix.needsUpdate = true;
    },
  };
}
