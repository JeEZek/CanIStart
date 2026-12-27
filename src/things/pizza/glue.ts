import { type Object3D, Vector3 } from 'three/webgpu';
import { angleOf, FRONT, GUESTS, SLICES, TOP } from './layout.ts';
import { THREADS, threadsLeft } from './logic.ts';
import type { Moment } from './moment.ts';
import type { createSlices } from './slices.ts';
import { createStrands } from './strands.ts';

/**
 * Where a thread sticks: on the table, from the middle of its slice, and on the lower side of the slice, aside and along.
 * There it was glued before somebody pulled.
 */
const PLACES = [
  { angle: 0, from: 0.5, high: 0.1, aside: 0, along: 0.2, wide: 0.13 },
  { angle: 0.24, from: 0.62, high: 0.03, aside: 0.1, along: 0.52, wide: 0.09 },
  { angle: -0.25, from: 0.7, high: 0.02, aside: -0.13, along: 0.64, wide: 0.1 },
  { angle: 0.22, from: 0.98, high: 0.01, aside: 0.26, along: 1, wide: 0.1 },
];
const COUNT = THREADS * (GUESTS.length + 1);
/** How thin a thread is in its middle: a short one and a long one. How far it hangs down for every meter, and at most. */
const GUM = { short: 0.052, long: 0.02, sags: 0.12, most: 0.13 };
/** Every drop is as long as the way it flies in this time. */
const BURST = { up: 4, out: 1.7, gravity: 11, seconds: 0.035 };

/** All the glue that hangs and flies. When it gives up, it bursts into round drops. */
export function createGlue(table: Object3D, { find }: ReturnType<typeof createSlices>) {
  const strands = createStrands(COUNT);
  const from = new Vector3();
  const to = new Vector3();

  /** `part` is how much of the thread there still is. */
  function putThread(slice: number, i: number, part: number, size: number) {
    const place = PLACES[i];
    if (!place || part <= 0) return;
    // One sees them better at the side that is nearer to the camera.
    const side = slice > 0 && slice < SLICES / 2 ? -1 : 1;
    const angle = angleOf(slice) + place.angle * side;
    from.set(Math.sin(angle) * place.from, TOP + place.high, Math.cos(angle) * place.from);
    from.applyMatrix4(table.matrix);
    find(slice, to.set(place.aside * side, 0.03, place.along));
    if (part < 1) {
      strands.drop(from, to.lerp(from, 1 - part), place.wide * size * 0.6);
      return;
    }
    const long = from.distanceTo(to);
    const thin = GUM.long + (GUM.short - GUM.long) * Math.exp(-long);
    strands.stretch(from, to, place.wide * size, thin * size, Math.min(GUM.most, long * GUM.sags));
  }

  /** Small drops and large ones fly up and out. */
  function burst(since: number) {
    for (let i = 0; i < COUNT; i++) {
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
    view: strands.view,
    draw({ pizza, jolt, since }: Moment) {
      strands.clear();
      if (since > 0) {
        burst(since);
        return;
      }
      const left = threadsLeft(pizza);
      for (let i = 0; i < THREADS; i++) {
        // The one that has just torn whips back to the table.
        const part = i < left ? 1 : i === left ? jolt ** 3 : 0;
        putThread(FRONT, i, part, 1.1 - 0.5 * pizza.worn);
        for (const slice of GUESTS) putThread(slice, i, 1, 1);
      }
    },
  };
}
