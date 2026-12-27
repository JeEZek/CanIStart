import { type Grip, handsOf, type Point } from '../../core/grab.ts';
import type { Walker } from '../../core/walk.ts';
import { ENDS, rootOf } from './spots.ts';

/** A strip of tape comes off the cardboard in so many parts. */
export const PARTS = 3;

export interface Strip {
  /** Where one takes it. */
  readonly end: Point;
  /** So many of its parts have come off. */
  readonly torn: number;
}

/** So far from its root he can stand before it stretches, and there a part comes off. Then it is longer by `part`. */
const LEASH = { free: 1.2, most: 2.5, part: 0.35 };
/** How quickly the loose end is in his hands, and how quickly it is back at its place. */
const CATCHES = 0.35;
const RETURNS = 0.14;
const BECKONS = { high: 0.36, aside: 0.27, haste: 0.09 };

export const STRIPS: readonly Strip[] = ENDS.map((end) => ({ end, torn: 0 }));

export const isOff = ({ torn }: Strip): boolean => torn >= PARTS;

export function leashOf({ end, torn }: Strip, i: number): Grip {
  const { free, most, part } = LEASH;
  const more = torn * part;
  return { at: end, root: rootOf(i, torn / PARTS), free: free + more, most: most + more };
}

const towards = (from: Point, to: Point, part: number): Point => ({
  x: from.x + (to.x - from.x) * part,
  y: from.y + (to.y - from.y) * part,
  z: from.z + (to.z - from.z) * part,
});

/** Somebody holds it and has stretched it so far, from 0 to 1. */
export const stretch = ({ end, torn }: Strip, visitor: Walker, pull: number): Strip => ({
  end: towards(end, handsOf(visitor, pull), CATCHES),
  torn: pull < 1 ? torn : torn + 1,
});

/** It waves with its end, to both sides and up. After 0 steps it still lies at its place. */
function beckon({ x, y, z }: Point, steps: number): Point {
  const wave = Math.sin(steps * BECKONS.haste);
  return { x: x + wave * BECKONS.aside, y: y + wave ** 2 * BECKONS.high, z };
}

/** Nobody pulls at it. It goes back to its place and beckons. */
export const hang = (strip: Strip, i: number, beckons: number): Strip => ({
  ...strip,
  end: towards(strip.end, beckon(ENDS[i] ?? strip.end, beckons), RETURNS),
});
