import { type InstancedMesh, type Matrix4, Object3D, Vector3 } from 'three/webgpu';
import { repeat } from '../../shared/many.ts';
import { angleOf, TOP } from './layout.ts';
import { THREADS, threadsLeft } from './logic.ts';
import { buildGlue } from './parts.ts';
import type { Moment } from './slices.ts';

/** Where a thread begins and where on the slice it ends: aside and along. */
const HIS = [
  { side: -0.75, on: 0.9 },
  { side: 0.8, on: 1.2 },
  { side: 0.3, on: 0.5 },
  { side: -0.25, on: 0.3 },
];

interface Glue {
  readonly view: InstancedMesh;
  draw(moment: Moment, slices: readonly Matrix4[]): void;
}

/** The threads between his slice and the table, all in one mesh. */
export function createGlue(table: Object3D): Glue {
  const view = repeat(buildGlue(), THREADS);
  const place = new Object3D();
  const end = new Vector3();
  let next = 0;

  function put() {
    place.updateMatrix();
    view.setMatrixAt(next++, place.matrix);
  }

  function putThread(slice: number, matrix: Matrix4, i: number, part: number, thin: number) {
    const { side, on } = HIS[i] ?? { side: 0, on: 0 };
    const angle = angleOf(slice) + side * 0.5;
    const from = 0.55 + on * 0.4;
    place.position.set(Math.sin(angle) * from, TOP + 0.12, Math.cos(angle) * from);
    place.position.applyMatrix4(table.matrix);
    end.set(side * on * 0.4, 0.1, on).applyMatrix4(matrix);
    const long = Math.max(0.05, place.position.distanceTo(end));
    const wide = thin / Math.sqrt(Math.max(0.5, long));
    place.lookAt(end);
    place.scale.set(wide * part, wide * part, long * part);
    put();
  }

  return {
    view,
    draw({ pizza }, slices) {
      next = 0;
      view.instanceMatrix.needsUpdate = true;
      const left = threadsLeft(pizza);
      const mine = slices[pizza.mine];
      for (let i = 0; i < THREADS; i++) {
        // The one that has just torn whips back to the table.
        const part = i < left ? 1 : i === left ? pizza.jolt ** 3 : 0;
        if (mine) putThread(pizza.mine, mine, i, part, 0.22 - 0.13 * pizza.worn);
      }
    },
  };
}
