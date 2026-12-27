import { shorten, type Wish } from '../../core/input.ts';
import type { Walker } from '../../core/walk.ts';

interface Point {
  readonly x: number;
  readonly z: number;
}

/** He runs towards a point of the trail that is so far ahead of him. */
const AHEAD = 2;
/** So near to the last point he has arrived. */
const ARRIVES = 1;
const JUMPS_EVERY = 170;
/** From time to time he stands still, as somebody who reads a sign. The numbers are steps of the game. */
const STANDS = { every: 300, long: 80 };
const STANDING: Wish = { right: 0, ahead: 0, jump: false };
/** After so many steps he looks whether he still gets on. If not, he runs aside until he looks again. */
const LOOKS_EVERY = 20;
const GETS_ON = 0.8;
/** So far he turns away from the trail then, in radians. */
const ASIDE = 1.2;

const between = (one: Point, other: Point) => Math.hypot(one.x - other.x, one.z - other.z);

function findNearest(trail: readonly Point[], walker: Walker): number {
  const ways = trail.map((point) => between(point, walker));
  return ways.indexOf(Math.min(...ways));
}

/**
 * Runs along the trail from the place where he stands to its end, one wish for each step. Null: he has arrived.
 * He does not know what stands in his way. When he does not get on, he tries it on the left and then on the right.
 */
export function createRun(trail: readonly Point[]): (walker: Walker) => Wish | null {
  let next: number | null = null;
  let steps = 0;
  let standing = 0;
  let old: Point | null = null;
  let aside = 0;
  let side = 1;

  function look(walker: Walker): void {
    const isStuck = old !== null && between(old, walker) < GETS_ON;
    aside = isStuck ? side * ASIDE : 0;
    if (isStuck) side = -side;
    old = walker;
  }

  return (walker) => {
    next ??= findNearest(trail, walker);
    let goal = trail[next];
    while (goal && next < trail.length - 1 && between(goal, walker) < AHEAD) goal = trail[++next];
    if (!goal || between(goal, walker) < ARRIVES) return null;

    if (standing > 0) {
      standing--;
      return STANDING;
    }
    if (steps % LOOKS_EVERY === 0) look(walker);
    steps++;
    if (steps % STANDS.every === 0) standing = STANDS.long;
    const way = Math.atan2(goal.x - walker.x, walker.z - goal.z) + aside;
    return { ...shorten(Math.sin(way), Math.cos(way)), jump: steps % JUMPS_EVERY === 0 };
  };
}
