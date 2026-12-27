import type { Fish } from './fish.ts';
import { LEAP_STEPS } from './logic.ts';

/** Who is alive jumps for joy again and again, one fish after the other. All in steps. */
const HOPS = { first: 80, every: 400, later: 67, long: 54 };

/** How long ago number `i` left the water or fell back into it, in steps. */
export interface Hop {
  /** From 0 to 1 while it is in the air, otherwise null. */
  readonly part: number | null;
  readonly sinceWater: number;
}

/** A small jump that changes nothing. It only follows from the time since the fish has become alive. */
export function hopOf({ isAlive, leap, landed }: Fish, i: number, share: number): Hop {
  const time = landed + share - HOPS.first - i * HOPS.later;
  if (!isAlive || leap !== null || time < 0) return { part: null, sinceWater: landed + share };
  const since = time % HOPS.every;
  if (since < HOPS.long) return { part: since / HOPS.long, sinceWater: since };
  return { part: null, sinceWater: since - HOPS.long };
}

/** How far it is on its way through the air when somebody has touched it. */
export const leapOf = (leap: number, share: number): number =>
  Math.min(1, (leap + share) / LEAP_STEPS);
