import { type InstancedMesh, type Matrix4, Object3D, Vector3 } from 'three/webgpu';
import { repeat } from '../../shared/many.ts';
import { angleOf, GUESTS, TOP } from './layout.ts';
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
const THEIRS = HIS.slice(0, 2);
/** Flat pieces under the bottle: where they are, how wide and how deep. */
const PUDDLES = [
  { x: 0, z: -0.85, wide: 1.5, deep: 1.7 },
  { x: 0, z: -0.6, wide: 1.9, deep: 1.1 },
];
/** Drops at the edge of the table: the direction and how long they are. */
const DROPS = [
  { angle: -0.45, long: 0.5 },
  { angle: 0.4, long: 0.35 },
  { angle: 0.95, long: 0.55 },
  { angle: -1.05, long: 0.4 },
];
const COUNT = HIS.length + THEIRS.length * GUESTS.length + PUDDLES.length + DROPS.length;
const BURST = { up: 4, out: 1.6, gravity: 11 };

interface Glue {
  readonly view: InstancedMesh;
  draw(moment: Moment, slices: readonly Matrix4[]): void;
}

/** All the glue in one mesh: threads, puddles and drops. When it gives up, it bursts into small pieces. */
export function createGlue(table: Object3D): Glue {
  const view = repeat(buildGlue(), COUNT);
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

  function putOnTable(x: number, y: number, z: number, size: readonly [number, number, number]) {
    place.position.set(x, y, z).applyMatrix4(table.matrix);
    place.quaternion.copy(table.quaternion);
    place.scale.set(...size);
    put();
  }

  function burst(since: number) {
    for (let i = 0; i < COUNT; i++) {
      const angle = i * 2.4;
      const out = 0.5 + (BURST.out + (i % 3) * 0.6) * since;
      const up = TOP + (BURST.up + (i % 4) * 0.7) * since - (BURST.gravity * since * since) / 2;
      place.position.set(Math.sin(angle) * out, up, Math.cos(angle) * out);
      place.rotation.set(since * 9 + i, since * 7, 0);
      place.scale.setScalar(up > 0 ? 0.17 : 0);
      put();
    }
  }

  return {
    view,
    draw({ pizza, since }, slices) {
      next = 0;
      view.instanceMatrix.needsUpdate = true;
      if (since > 0) {
        burst(since);
        return;
      }
      const left = threadsLeft(pizza);
      const mine = slices[pizza.mine];
      for (let i = 0; i < THREADS; i++) {
        // The one that has just torn whips back to the table.
        const part = i < left ? 1 : i === left ? pizza.jolt ** 3 : 0;
        if (mine) putThread(pizza.mine, mine, i, part, 0.22 - 0.13 * pizza.worn);
      }
      for (const slice of GUESTS) {
        const theirs = slices[slice];
        THEIRS.forEach((_, i) => {
          if (theirs) putThread(slice, theirs, i, 1, 0.15);
        });
      }
      for (const { x, z, wide, deep } of PUDDLES) {
        putOnTable(x, TOP + 0.13, z, [wide, 0.05, deep]);
      }
      for (const { angle, long } of DROPS) {
        const x = Math.sin(angle) * 1.93;
        putOnTable(x, TOP - long / 2, Math.cos(angle) * 1.93, [0.15, long, 0.15]);
      }
    },
  };
}
