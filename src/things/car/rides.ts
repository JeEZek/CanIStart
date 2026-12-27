import { arc, smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { CAR } from './road.ts';

/** One happy drive of the repaired car. */
export interface Ride {
  readonly from: number;
  readonly to: number;
  readonly seconds: number;
  /** With a leap it goes so high and turns over so often in the air. */
  readonly high: number;
  readonly flips: number;
  readonly age: number;
}

/** It drives back and forth along the front of the ring, so far to both sides. */
const LIMIT = 3.6;
const DRIVES = { speed: 7, seconds: 0.55 };
const LEAPS = { seconds: 0.95, high: 2.4 };
/** Here the last one ends, so that the car and the note stand beside the visitor and not on the sign. */
const HOME = -0.4;
/** It stops so far before somebody who stands where it wants to go. */
const BEFORE_HIM = CAR.long + 0.7;
/** Over somebody on the road it begins to rise so far before him. */
const OVER_HIM = { high: 1.5, before: 3.5, rises: 1.6, beside: 1.95, falls: 0.8 };
/** In one step it rises or comes down at most so far. */
const RISES = 0.12;

const isOnRoad = ({ z }: Walker): boolean => Math.abs(z) < CAR.wide + 0.38;

/** Starts at `from`. The last one is a leap home, all others go as far as they may to this side. */
export function startRide(from: number, side: number, isLast: boolean, visitor: Walker): Ride {
  let to = isLast ? HOME : side * LIMIT;
  if (isOnRoad(visitor) && Math.abs(visitor.x - to) < BEFORE_HIM)
    to = visitor.x + (Math.sign(from - visitor.x) || 1) * BEFORE_HIM;
  to = Math.min(LIMIT, Math.max(-LIMIT, to));
  const seconds = Math.max(DRIVES.seconds, Math.abs(to - from) / DRIVES.speed);
  return isLast
    ? { from, to, ...LEAPS, flips: Math.sign(from - to), age: 0 }
    : { from, to, seconds, high: 0, flips: 0, age: 0 };
}

export const isOver = ({ age, seconds }: Ride): boolean => age * STEP_SECONDS >= seconds;

/** So high it has to be here, because somebody stands on its way. If it stops before him or leaves him behind, it stays down. */
function liftOver(way: number, { from, to }: Ride, visitor: Walker): number {
  const { high, before, rises, beside, falls } = OVER_HIM;
  const ahead = Math.sign(to - from);
  const passes = (far: number) => smooth(far * ahead + BEFORE_HIM);
  return (
    high *
    smooth((before - Math.abs(visitor.x - way)) / rises) *
    smooth((beside - Math.abs(visitor.z)) / falls) *
    passes(to - visitor.x) *
    passes(visitor.x - from)
  );
}

/** One step closer to this height. */
export const rise = (from: number, to: number): number =>
  from + Math.min(RISES, Math.max(-RISES, to - from));

/** Where the car is on this ride, how far it is turned over, and which part of its height is there because of him. */
export function placeOf(ride: Ride, visitor: Walker, liftBefore: number) {
  const { from, to, seconds, high, flips, age } = ride;
  const part = Math.min(1, (age * STEP_SECONDS) / seconds);
  const way = from + (to - from) * smooth(part);
  const lift = rise(liftBefore, liftOver(way, ride, visitor));
  return {
    way,
    y: Math.max(high * arc(part), lift),
    tilt: flips * Math.PI * 2 * smooth(part) + Math.sign(to - from) * lift * 0.15,
    lift,
  };
}
