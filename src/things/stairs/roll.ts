import { arc } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { floorAt } from './floor.ts';
import { DOOR, FIRST } from './track.ts';

/** They come to their place at the door. After it nothing moves any more. */
interface Arrival {
  readonly from: number;
  /** Whoever carries them there lifts them so high. */
  readonly high: number;
  /** They come too fast, so for a moment they stand on two wheels: so far they tip over, for every meter of their height. */
  readonly tips: number;
  readonly steps: number;
}

export interface Roll {
  /** How far they have rolled along the walls. 0 is the middle of the blank wall. */
  readonly way: number;
  /** In meters per second. Plus is towards the door. */
  readonly speed: number;
  readonly arrival: Arrival | null;
}

/** Who moves them: nobody, somebody who pushes, or somebody who rides on them. */
export type Drive = 'nobody' | 'pushed' | 'pushed back' | 'ridden';

/** So fast they get in the end, and so much their speed changes in a second. */
const DRIVES: Readonly<Record<Drive, { readonly to: number; readonly gains: number }>> = {
  nobody: { to: 0, gains: 0.7 },
  pushed: { to: 3.4, gains: 2.2 },
  'pushed back': { to: -1.2, gains: 2 },
  ridden: { to: 4.6, gains: 1.5 },
};
/** So near to the door they see it and do not stop any more. */
const SEES = { far: 0.9, speed: 1 };
const ARRIVES_STEPS = 24;
/** How far they tip over at the door, for every meter per second. */
const TIPS = 0.085;
/** They stop in front of the visitor. Something lower than this rolls under his feet. */
const STOPS = 0.4;

export const STANDS: Roll = { way: 0, speed: 0, arrival: null };

export const isAtDoor = ({ arrival }: Roll): boolean =>
  arrival !== null && arrival.steps >= ARRIVES_STEPS;

/** Where somebody can stand on them. While they are in the air, nowhere. */
export const standsAt = (roll: Roll): number | null =>
  roll.arrival && roll.arrival.high > 0 && !isAtDoor(roll) ? null : roll.way;

/** How much of their arrival is over, `later` steps after the last step. */
const arrivedPart = ({ arrival }: Roll, later: number): number =>
  arrival ? Math.min(1, Math.max(0, arrival.steps + later) / ARRIVES_STEPS) : 0;

/** How high they are, `later` steps after the last step. */
export const heightOf = (roll: Roll, later = 0): number =>
  (roll.arrival?.high ?? 0) * arc(arrivedPart(roll, later));

/** How far they stand on two wheels, for every meter of their height. */
export const tipOf = (roll: Roll, later = 0): number =>
  (roll.arrival?.tips ?? 0) * arc(arrivedPart(roll, later));

/** From wherever they are they come to the door in one leap. */
export const leap = ({ way }: Roll, high: number): Roll => ({
  way,
  speed: 0,
  arrival: { from: way, high, tips: 0, steps: 0 },
});

function speedAfter({ way, speed }: Roll, drive: Drive): number {
  const { to, gains } = DRIVES[drive];
  const change = gains * STEP_SECONDS;
  const next = speed < to ? Math.min(to, speed + change) : Math.max(to, speed - change);
  const seesDoor = drive === 'nobody' && speed > 0 && way > DOOR - SEES.far;
  return seesDoor ? Math.max(SEES.speed, next) : next;
}

/** One step of the wheels. */
export function rollOn(roll: Roll, drive: Drive, visitor: Walker): Roll {
  const { way, arrival } = roll;
  if (arrival) {
    // It goes on counting when they stand. Otherwise the pictures between two steps would show them tipped over again.
    const steps = arrival.steps + 1;
    const to = arrival.from + (DOOR - arrival.from) * Math.min(1, steps / ARRIVES_STEPS);
    return { way: to, speed: 0, arrival: { ...arrival, steps } };
  }
  const speed = speedAfter(roll, drive);
  const to = way + speed * STEP_SECONDS;
  if (to <= FIRST) return { way: FIRST, speed: 0, arrival: null };
  if (floorAt(to, visitor) - visitor.y > STOPS) return { ...roll, speed: 0 };
  if (to < DOOR) return { way: to, speed, arrival: null };
  return {
    way: DOOR,
    speed: 0,
    arrival: { from: DOOR, high: 0, tips: speed * TIPS, steps: 0 },
  };
}
