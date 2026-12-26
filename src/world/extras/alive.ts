import type { Walker } from '../../core/walk.ts';

/** Seconds between two blinks, how long one takes, and how much of an eye is left then. */
const BLINKS = { every: 3.7, seconds: 0.15, open: 0.08 };

/** How far an eye is open, from nearly 0 to 1. With another `shift` two animals never blink together. */
export const blink = (now: number, shift = 0): number =>
  (now + shift) % BLINKS.every < BLINKS.seconds ? BLINKS.open : 1;

/** The same angle on its short way, between half a turn to the left and half a turn to the right. */
export const shortTurn = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));

/** How far to turn for a look at the visitor. No neck goes farther than `most` from its `home`. */
export function lookAt({ x, z }: Pick<Walker, 'x' | 'z'>, most: number, home = 0): number {
  return Math.max(-most, Math.min(most, shortTurn(Math.atan2(x, z) - home)));
}
