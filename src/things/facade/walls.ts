import type { Circle } from '../../core/walk.ts';
import { FULL, fromHouse, HALF, SANDBAG, type Spot, TABLE } from './frame.ts';

/** Nobody comes closer to the middle of a wall: half of a body and half of the wall. */
const CLOSE = 0.35;

/** Is there a folded wall at this place? They reach from the front to the edge, which is so far behind it. */
export const isWall = ({ x, deep }: Spot, depth: number): boolean =>
  deep >= 0 && deep <= depth + CLOSE && Math.abs(Math.abs(x) - HALF) <= CLOSE;

/** Is that inside of the whole house or in one of its walls? */
export const isInside = ({ x, deep }: Spot): boolean =>
  deep > -CLOSE && deep < FULL + CLOSE && Math.abs(x) < HALF + CLOSE;

const post = (x: number, deep: number, radius: number): Circle => ({
  ...fromHouse({ x, deep }),
  radius,
});

/** What stands there until the house is whole: the front, the table with the family, and the sandbag. */
export const UNTIL_WHOLE: readonly Circle[] = [
  // So close to each other that he slides along the front, and at its ends around the corner.
  ...Array.from({ length: 18 }, (_, i) => post((i - 8.5) * 0.2, 0, 0.3)),
  post(-HALF - 0.06, 0.1, 0.3),
  post(HALF + 0.06, 0.1, 0.3),
  post(TABLE.x, TABLE.deep, 0.9),
  { ...post(SANDBAG.x, SANDBAG.deep, 0.15), top: 0.44 },
];
