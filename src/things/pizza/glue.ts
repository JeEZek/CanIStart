import { Group, type Matrix4, Object3D, Vector3 } from 'three/webgpu';
import { repeat } from '../../shared/many.ts';
import { angleOf, GUESTS, TOP } from './layout.ts';
import { THREADS, threadsLeft } from './logic.ts';
import type { Moment } from './moment.ts';
import { buildGlue } from './parts.ts';
import { createStrands } from './strands.ts';

/** Where a thread begins and where on the slice it ends: aside and along. */
const HIS = [
  { side: -0.75, on: 0.9 },
  { side: 0.8, on: 1.2 },
  { side: 0.3, on: 0.5 },
  { side: -0.25, on: 0.3 },
];
const THEIRS = HIS.slice(0, 2);
const COUNT = HIS.length + THEIRS.length * GUESTS.length;
const DROPS = 16;
/** Every drop is as long as the way it flies in this time. */
const BURST = { up: 4, out: 1.7, gravity: 11, seconds: 0.035 };

interface Glue {
  readonly view: Group;
  draw(moment: Moment, slices: readonly Matrix4[]): void;
}

/** All the glue that hangs and flies. When it gives up, it bursts into round drops. */
export function createGlue(table: Object3D): Glue {
  const threads = repeat(buildGlue(), COUNT);
  const strands = createStrands(DROPS);
  const place = new Object3D();
  const from = new Vector3();
  const to = new Vector3();
  let next = 0;

  function put() {
    place.updateMatrix();
    threads.setMatrixAt(next++, place.matrix);
  }

  function putThread(slice: number, matrix: Matrix4, i: number, part: number, thin: number) {
    const { side, on } = HIS[i] ?? { side: 0, on: 0 };
    const angle = angleOf(slice) + side * 0.5;
    const away = 0.55 + on * 0.4;
    place.position.set(Math.sin(angle) * away, TOP + 0.12, Math.cos(angle) * away);
    place.position.applyMatrix4(table.matrix);
    to.set(side * on * 0.4, 0.1, on).applyMatrix4(matrix);
    const long = Math.max(0.05, place.position.distanceTo(to));
    const wide = thin / Math.sqrt(Math.max(0.5, long));
    place.lookAt(to);
    place.scale.set(wide * part, wide * part, long * part);
    put();
  }

  /** Small drops and large ones fly up and out. */
  function burst(since: number) {
    for (let i = 0; i < DROPS; i++) {
      const angle = i * 2.4;
      const out = BURST.out + (i % 3) * 0.7;
      const rise = BURST.up + (i % 4) * 0.7;
      const up = TOP + rise * since - (BURST.gravity * since * since) / 2;
      if (up < 0) continue;
      const far = 0.4 + out * since;
      from.set(Math.sin(angle) * far, up, Math.cos(angle) * far);
      const wide = 0.028 + ((i * 7) % 5) * 0.011;
      to.set(Math.sin(angle) * out, rise - BURST.gravity * since, Math.cos(angle) * out);
      to.multiplyScalar(BURST.seconds + (wide * 2) / to.length()).add(from);
      strands.drop(from, to, wide);
    }
  }

  return {
    view: new Group().add(threads, strands.view),
    draw({ pizza, since }, slices) {
      next = 0;
      strands.clear();
      threads.visible = since === 0;
      threads.instanceMatrix.needsUpdate = true;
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
    },
  };
}
