import type { Act } from '../../core/act.ts';
import { type Grip, isNear, type Point } from '../../core/grab.ts';
import type { Wish } from '../../core/input.ts';
import type { Walker } from '../../core/walk.ts';
import { turnedAfter } from './flight.ts';
import { type Lean, leanOn, UPRIGHT } from './lean.ts';
import { ask, begin, isPushing, isRiding, type Ride, rideOn } from './ride.ts';
import { type Drive, isAtDoor, leap, type Roll, rollOn, STANDS } from './roll.ts';
import { PUSH, PUSH_HERE } from './texts.ts';
import { bendAt, besideAt, FIRST, LONG, placeAt, RAIL, WIDE } from './track.ts';

export interface Stairs {
  readonly roll: Roll;
  /** What the visitor does with them. null: he runs around by himself. */
  readonly ride: Ride | null;
  /** From where he can push them: -1 from their left side, 1 from the wrong one, 0 from nowhere because he is in the air. */
  readonly side: number;
  /** How long he has pushed, from 0 to 1. Then the wheels give way. */
  readonly strain: number;
  readonly lean: Lean;
  readonly steps: number;
}

/** So near to the rail on the wrong side he takes that one. */
const WRONG = { from: WIDE / 2, to: 1.45, out: LONG + 0.2 };
/** He pushes for so many steps until the wheels give way. */
const GIVES_STEPS = 32;
/** Nobody pulls at them, so this only says from how far away he can take them. */
const LEASH = { free: 0.3, most: 1 };
/** So fast they are when he leans into the bend with all his weight. */
const FAST = 4;
/** Over the head of the visitor. */
const OVER_HIM = 1.5;

/** Where the end of a rail is. It is of steel, so it goes where the stairs go. */
function railAt({ roll, lean }: Stairs, side: number): Point {
  const { x, z } = placeAt(roll.way, { aside: side * RAIL.aside, out: RAIL.out });
  return { x: x + lean.at.x * RAIL.high, y: RAIL.high, z: z + lean.at.z * RAIL.high };
}

export const start: Stairs = {
  roll: STANDS,
  ride: null,
  side: -1,
  strain: 0,
  lean: UPRIGHT,
  steps: 0,
};

export const isRepaired = ({ roll }: Stairs): boolean => isAtDoor(roll);

/** The whole orange part reaches from one rail to the other one. */
export function gripOf(stairs: Stairs): Grip | null {
  const { roll, ride, side } = stairs;
  if (roll.arrival || ride || side === 0) return null;
  // Only from the wrong side somebody gets them to the end of the wall.
  const hint = roll.way === FIRST ? PUSH_HERE : PUSH;
  const [at, root] = [railAt(stairs, side), railAt(stairs, -side)];
  return { at, root, ...LEASH, isSoft: true, hint };
}

/** What he does while they take him along, for `world/visitor/deeds/`. */
export function actOf({ ride, roll, strain }: Stairs): Act | null {
  if (!ride) return null;
  const { stage, him: walker, steps } = ride;
  if (isRiding(ride)) {
    const part = -bendAt(roll.way) * Math.min(1, roll.speed / FAST);
    return { deed: 'rides', walker, part };
  }
  if (stage === 'sits') return { deed: 'picnics', walker, part: 1 };
  if (stage === 'flies') {
    const part = turnedAfter(steps);
    // Already in the air he stretches his legs.
    return { deed: part < 1 ? 'flies' : 'picnics', walker, part };
  }
  const heavy = roll.speed === 0 ? 0.6 + 0.4 * strain : 1 - Math.abs(roll.speed) / FAST;
  return { deed: 'pushes', walker, part: isPushing(ride) ? heavy : 0 };
}

function sideOf(roll: Roll, visitor: Walker): number {
  if (visitor.rise !== 0) return 0;
  const { aside, out } = besideAt(roll.way, visitor);
  const isWrong = aside > WRONG.from && aside < WRONG.to && out > 0 && out < WRONG.out;
  return isWrong && roll.way > FIRST ? 1 : -1;
}

function nextRide(stairs: Stairs, visitor: Walker, wish: Wish): Ride | null {
  if (stairs.ride) return ask(stairs.ride, visitor, wish);
  const grip = gripOf(stairs);
  // As soon as he sees the hint he runs there by himself.
  return wish.grabs && grip && isNear(grip, visitor) ? begin(visitor, stairs.side) : null;
}

function driveOf(ride: Ride | null, isLoose: boolean): Drive {
  if (ride && isRiding(ride)) return 'ridden';
  if (!ride || !isPushing(ride) || !isLoose) return 'nobody';
  return ride.side < 0 ? 'pushed' : 'pushed back';
}

/** One step. */
export function step(stairs: Stairs, visitor: Walker, wish: Wish): Stairs {
  const { roll: before } = stairs;
  const ride = nextRide(stairs, visitor, wish);
  const pushes = ride !== null && isPushing(ride);
  const strain = Math.min(1, Math.max(0, stairs.strain + (pushes ? 1 : -1) / GIVES_STEPS));
  const roll = rollOn(before, driveOf(ride, strain === 1 || before.speed !== 0), visitor);
  const hasBumped = roll.way === FIRST && before.way > FIRST;
  return {
    roll,
    ride: ride && rideOn(ride, roll, hasBumped),
    side: sideOf(roll, visitor),
    strain,
    lean: leanOn(stairs.lean, { before, roll, ride, strain, hasBumped }, visitor),
    steps: stairs.steps + 1,
  };
}

/** Kirill does it himself: from wherever they are they leap to the door at once. */
export const finish = (stairs: Stairs): Stairs =>
  stairs.roll.arrival ? stairs : { ...stairs, ride: null, roll: leap(stairs.roll, OVER_HIM) };
