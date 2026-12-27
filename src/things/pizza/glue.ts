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
/**
 * The threads of the visitor go like a fan to both sides of the gap that his slice has left, each one with a thin one
 * beside it. The last ones tear first.
 */
const MINE = [
  { angle: 0.05, from: 1.3, high: 0.02, aside: 0, along: 0.09, wide: 0.15 },
  { angle: 0.14, from: 1.45, high: 0.01, aside: 0.05, along: 0.24, wide: 0.07 },
  { angle: -0.18, from: 1.42, high: 0.01, aside: -0.12, along: 0.4, wide: 0.13 },
  { angle: -0.09, from: 1.54, high: 0.01, aside: -0.05, along: 0.5, wide: 0.07 },
  { angle: 0.29, from: 1.5, high: 0.01, aside: 0.22, along: 0.62, wide: 0.13 },
  { angle: 0.21, from: 1.57, high: 0.01, aside: 0.14, along: 0.72, wide: 0.07 },
  { angle: -0.38, from: 1.54, high: 0.03, aside: -0.34, along: 0.92, wide: 0.13 },
  { angle: -0.28, from: 1.57, high: 0.01, aside: -0.24, along: 0.98, wide: 0.07 },
];
const PER_THREAD = MINE.length / THREADS;
const DROPS = 6;
/** All threads, and the drops of the one that has just torn. */
const COUNT = THREADS * GUESTS.length + MINE.length + PER_THREAD + DROPS;
/** How thin a thread is in its middle: a short one and a long one. How far it hangs down for every meter, and at most. */
const GUM = { short: 0.052, long: 0.02, sags: 0.12, most: 0.13 };
/** The same for a thread of the visitor, as a part of its thick ends. Shortly before it tears it is so much thinner. */
const MY_GUM = { short: 0.42, long: 0.2, worn: 0.6 };
/** Those that nobody pulls yet hang through, but not through the table, and swing. */
const SLACK = { least: 0.04, sags: 0.1, most: 0.22, swings: 0.1, often: 4 };
/** All of them tremble when one tears, and the tight one trembles before it does. */
const TREMBLES = { often: 55, far: 0.1, before: 0.3 };
/** So soon a thread has whipped back. Then only its drops fly. */
const WHIPS = 0.22;
/** Every drop is as long as the way it flies in this time. */
const FLIES = { gravity: 11, seconds: 0.035 };
const BURST = { up: 4, out: 1.7 };
const SPLASH = { up: 1.6, out: 1.5, seconds: 0.8 };

type Place = (typeof PLACES)[number];

/** All the glue that hangs and flies. When it gives up, it bursts into round drops. */
export function createGlue(table: Object3D, { find }: ReturnType<typeof createSlices>) {
  const strands = createStrands(COUNT);
  const from = new Vector3();
  const to = new Vector3();
  const middle = new Vector3();

  /** Finds both ends of a thread. One sees the threads of the guests better at the side that is nearer to the camera. */
  function findEnds(slice: number, place: Place) {
    const side = slice > 0 && slice < SLICES / 2 ? -1 : 1;
    const angle = angleOf(slice) + place.angle * side;
    from.set(Math.sin(angle) * place.from, TOP + place.high, Math.cos(angle) * place.from);
    from.applyMatrix4(table.matrix);
    find(slice, to.set(place.aside * side, 0.03, place.along));
    return from.distanceTo(to);
  }

  const thinness = (long: number, { short, long: least }: { short: number; long: number }) =>
    least + (short - least) * Math.exp(-long);

  /** A drop that flies away from `from`, `out` and up, so many seconds after it began. */
  function fly(i: number, seconds: number, out: number, rise: number): void {
    const angle = i * 2.4;
    from.x += Math.sin(angle) * out * seconds;
    from.y += rise * seconds - (FLIES.gravity * seconds * seconds) / 2;
    from.z += Math.cos(angle) * out * seconds;
    if (from.y < 0) return;
    const wide = 0.028 + ((i * 7) % 5) * 0.011;
    to.set(Math.sin(angle) * out, rise - FLIES.gravity * seconds, Math.cos(angle) * out);
    to.multiplyScalar(FLIES.seconds + (wide * 2) / to.length()).add(from);
    strands.drop(from, to, wide);
  }

  /** It whips back to the table and to the slice, and drops fly from its middle. */
  function tear(place: Place, seconds: number): void {
    const part = (1 - seconds / WHIPS) / 2;
    if (part > 0) {
      strands.drop(from, middle.lerpVectors(from, to, part), place.wide * 0.6);
      strands.drop(to, middle.lerpVectors(to, from, part), place.wide * 0.6);
    }
    middle.lerpVectors(from, to, 0.5);
    for (let i = 0; i < DROPS; i++) {
      from.copy(middle);
      fly(i, seconds, SPLASH.out + (i % 3) * 0.4, SPLASH.up + (i % 2));
    }
  }

  /** The threads of the visitor. The one that tears next is tight, and it gets thinner and thinner. */
  function putMine({ pizza, tight, now, torn, jolt }: Moment) {
    const left = threadsLeft(pizza);
    const worn = pizza.worn * THREADS - (THREADS - left);
    MINE.forEach((place, i) => {
      const thread = Math.floor(i / PER_THREAD);
      if (thread > left || (thread === left && (i % PER_THREAD > 0 || torn > SPLASH.seconds)))
        return;
      const long = findEnds(FRONT, place);
      if (thread === left) {
        tear(place, torn);
        return;
      }
      const loose = left - thread - tight + (i % PER_THREAD) / 2;
      const sag = Math.min(SLACK.most, long * (SLACK.least + SLACK.sags * loose));
      const strain = thread === left - 1 ? worn * tight : 0;
      const trembles = (jolt + strain * TREMBLES.before) * TREMBLES.far;
      const sway =
        Math.sin(now * SLACK.often + i * 2) * Math.min(1, loose) * SLACK.swings * long +
        Math.sin(now * TREMBLES.often + i * 2) * trembles;
      const thin = place.wide * thinness(long, MY_GUM) * (1 - MY_GUM.worn * strain);
      strands.stretch(from, to, place.wide, thin, sag, sway);
    });
  }

  /** Small drops and large ones fly up and out from the whole pizza. */
  function burst(since: number) {
    for (let i = 0; i < COUNT; i++) {
      const angle = i * 2.4;
      from.set(Math.sin(angle) * 0.4, TOP, Math.cos(angle) * 0.4);
      fly(i, since, BURST.out + (i % 3) * 0.7, BURST.up + (i % 4) * 0.7);
    }
  }

  return {
    view: strands.view,
    draw(moment: Moment) {
      strands.clear();
      if (moment.since > 0) {
        burst(moment.since);
        return;
      }
      putMine(moment);
      for (const slice of GUESTS)
        for (const place of PLACES) {
          const long = findEnds(slice, place);
          const sag = Math.min(GUM.most, long * GUM.sags);
          strands.stretch(from, to, place.wide, thinness(long, GUM), sag);
        }
    },
  };
}
