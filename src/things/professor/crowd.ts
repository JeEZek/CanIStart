import { smooth } from '../../core/curves.ts';
import type { Circle } from '../../core/walk.ts';
import { AFTER_IT, FANS, OBSTACLES, type Spot } from './places.ts';
import { DONE, SLAM } from './wayDown.ts';

/** One of the people stands a little in the way of the board. When it comes he leaps aside. In steps of the fall. */
const LEAPS = { from: SLAM - 34, steps: 28, to: { x: -2.74, z: 2.7 } };
const RADIUS = 0.25;

/** Where the people stand who admire the famous one. */
export function fansAt(fallen: number): readonly Spot[] {
  const part = smooth((fallen - LEAPS.from) / LEAPS.steps);
  const [{ x, z }, ...others] = FANS;
  return [{ x: x + (LEAPS.to.x - x) * part, z: z + (LEAPS.to.z - z) * part }, ...others];
}

/** What stands in the way. */
export const obstaclesAt = (fallen: number): readonly Circle[] => [
  ...(fallen < DONE ? OBSTACLES : AFTER_IT),
  ...fansAt(fallen).map((fan) => ({ ...fan, radius: RADIUS })),
];

/** Is something else in the way than one step ago? */
export const hasMoved = (fallen: number): boolean =>
  fallen === DONE || (fallen > LEAPS.from && fallen <= LEAPS.from + LEAPS.steps);
