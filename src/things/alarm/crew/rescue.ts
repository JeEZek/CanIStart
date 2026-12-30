import { STEP_SECONDS } from '../../../core/steps.ts';
import type { Way } from '../ways.ts';
import { LASTS, type Man, sleeper, stepFirst, stepSecond, steps } from './firemen.ts';
import { PACE } from './runner.ts';
import { HOSE_LONG, STATIONS } from './stations.ts';

/** Everything that happens after the bell has rung. */
export interface Rescue {
  readonly steps: number;
  /** The first one sleeps on the left and takes the hose, the second one opens the water. */
  readonly men: readonly [Man, Man];
  /** How far the hose has rolled out, and how far the water has come in it, from 0 to 1. */
  readonly rolled: number;
  readonly bulge: number;
  /** So many steps somebody has been turning the wheel of the hydrant. */
  readonly opened: number;
  /** So many steps the water has been coming out, and so many it has been going into the fire. */
  readonly water: number;
  readonly aimed: number;
}

/** So fast the water runs through the hose. */
const BULGES = 3.6;
/** The roll goes a little faster than he runs alone, and it begins slowly. */
const ROLLS = { first: 1, more: 0.06, most: PACE.runs * 1.15 };

export const asleep: Rescue = {
  steps: 0,
  men: [sleeper(STATIONS.left, -1), sleeper(STATIONS.right, 1)],
  rolled: 0,
  bulge: 0,
  opened: 0,
  water: 0,
  aimed: 0,
};

/** The roll goes as fast as he can push it, faster and faster. */
function rollOut({ men: [first], rolled }: Rescue): number {
  if (first.does !== 'rolls') return rolled;
  const speed = Math.min(ROLLS.most, ROLLS.first + first.for * ROLLS.more);
  return Math.min(1, rolled + (speed * STEP_SECONDS) / HOSE_LONG);
}

/** The water comes when he has turned the wheel, but never farther than the hose. */
function fill({ men: [first, second], bulge, rolled }: Rescue): number {
  const isOpen = second.does === 'turns' && second.for >= steps(LASTS.turns);
  if (bulge === 0 && !isOpen) return 0;
  const most = rolled < 1 || first.does === 'lifts' ? Math.max(bulge, rolled - 0.06) : 1;
  return Math.min(most, bulge + (BULGES * STEP_SECONDS) / HOSE_LONG);
}

/** One step after the bell has rung. `him` is the visitor, everybody runs around him. */
export function step(last: Rescue, him: Way): Rescue {
  const { men, opened, water, aimed } = last;
  const [first, second] = men;
  return {
    steps: last.steps + 1,
    men: [stepFirst(last, him), stepSecond(last, him)],
    rolled: rollOut(last),
    bulge: fill(last),
    opened: second.does === 'turns' ? opened + 1 : opened,
    water: first.does === 'gets wet' || water > 0 ? water + 1 : 0,
    aimed: first.does === 'sprays' || aimed > 0 ? aimed + 1 : 0,
  };
}
