import { arc, smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { PEDESTAL_HIGH } from './places.ts';

/**
 * How the board comes down, told in steps since nobody can hold it any more. First it creeps over its edge, then its
 * own weight pulls it, and it lands on its face. When the real professor has leapt onto the pedestal, all is well.
 */

/** The board is so thick and so tall, and it does not bend. */
export const THICK = 0.15;
const TALL = 3.47;
/** So far below flat it lies: its lower edge stays on the rim of the pedestal, and its upper edge is on the ground. */
export const SLOPE = Math.asin(PEDESTAL_HIGH / TALL);
const LYING = Math.PI / 2 + SLOPE;

/** So far it leans when it tips over. It comes there in so many steps, and then it hangs still for a moment. */
export const TIPS = 0.42;
const COMES = 20;
const HANGS = 10;
/** Just above the ground the air under it brakes it a little. */
const AIR = { high: 0.18, brakes: 4 };
/** Twice as much as in the real world, so that nobody has to wait for it. */
const GRAVITY = 2 * 9.81;

/** A heavy rod that turns about its foot, step by step from where it tips over to the ground. */
const WAY_DOWN: readonly number[] = (() => {
  const angles = [TIPS];
  let at = TIPS;
  let speed = 0;
  while (at < LYING) {
    const brake = LYING - at < AIR.high ? AIR.brakes * speed : 0;
    speed += ((1.5 * GRAVITY * Math.sin(at)) / TALL - brake) * STEP_SECONDS;
    at = Math.min(LYING, at + speed * STEP_SECONDS);
    angles.push(at);
  }
  return angles;
})();
/** On the ground it bounces twice, so far and for so many steps. */
export const BOUNCES = [
  { far: 0.087, steps: 17 },
  { far: 0.0175, steps: 8 },
];

/** From here on it falls, and here it hits the ground. */
export const YANK = COMES + HANGS;
export const SLAM = YANK + WAY_DOWN.length - 1;
/** Here the paper face meets the head of whoever stands under it. */
export const BURST = SLAM - 4;
/** The real professor waits until everybody has seen it, and leaps. */
export const LEAP = { from: SLAM + 66, steps: 44 };
export const DONE = LEAP.from + LEAP.steps;

/** So far it bounces off the ground, in radians. */
export function bounceAt(fallen: number): number {
  let since = fallen - SLAM;
  if (since < 0) return 0;
  for (const { far, steps } of BOUNCES) {
    if (since < steps) return far * arc(since / steps);
    since -= steps;
  }
  return 0;
}

/** How far it leans back, `from` is how far it did in the beginning. Less than 0 is to the front. */
export function leanAt(from: number, fallen: number): number {
  if (fallen < YANK) return from - (TIPS + from) * smooth(fallen / COMES);
  if (fallen >= SLAM) return bounceAt(fallen) - LYING;
  const i = Math.floor(fallen - YANK);
  const here = WAY_DOWN[i] ?? LYING;
  const next = WAY_DOWN[i + 1] ?? LYING;
  return -here - (next - here) * (fallen - YANK - i);
}

/** How high the back of the board is when it lies there, so far up from its lower edge. */
export const topAt = (up: number): number =>
  Math.max(0, PEDESTAL_HIGH - up * Math.sin(SLOPE)) + THICK * Math.cos(SLOPE);
