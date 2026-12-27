import { type Grip, stretchOf } from '../../core/grab.ts';
import type { Walker } from '../../core/walk.ts';
import { type Cabin, QUIET, shake } from './cabin.ts';
import { type Driving, driveOn, LAP } from './drive.ts';
import { drawLoop, findGrip, isCloseTo, isTooFar, knotOf } from './loop.ts';
import { isHeldBack, pullOf } from './pull.ts';
import {
  groundAt,
  isInItsRoom,
  meet,
  pushOf,
  type Spot,
  seenFrom,
  standAt,
  unroll,
  WALL,
} from './road.ts';
import { highOf, ROUND, roll, wayOf } from './rolling.ts';
import { layRope, moveRope, type Rope, tossRope } from './rope.ts';

export interface Car extends Driving {
  readonly cabin: Cabin;
  readonly rope: Rope;
  /** He holds the loop, or he is so close that he can take it. */
  readonly isHeld: boolean;
  readonly isClose: boolean;
  /** How hard the rope pulls, from -1 to 1. It grows softly, and after every crash from the beginning. */
  readonly tension: number;
  /** It is pulled back, to where it came from. */
  readonly isBack: boolean;
  /** Somebody runs into it. */
  readonly isPushed: boolean;
  /** So many steps ago the wheels got round and the rope came off. */
  readonly sinceRound: number;
  /** Kirill has done it himself, so nobody has to wait for the happy drive. */
  readonly isFinished: boolean;
  readonly steps: number;
}

/** It is parked at the front and a little to the right, so that he pulls it to the left before the camera. */
const PARKED = { way: 1.6, y: 0 };
/** So softly the rope gets tight. */
const BUILDS = 0.05;
/** When somebody runs into the car so fast, its wheels rock, and its body leans away from him. */
const PUSHED = { from: 1.5, rocks: 1, along: 1.4, aside: 1.8 };
/** So high up it is out of the way of his head. */
const OVER_HIM = 1.1;
/** After so many steps the rope that has come off lies still. */
const ROPE_FLIES = 120;

export const start: Car = {
  ...PARKED,
  rolled: 0,
  speed: 0,
  grinds: 0,
  hit: 0,
  far: 0,
  rise: 0,
  dips: 0,
  flipped: 0,
  cabin: QUIET,
  rope: layRope(knotOf(PARKED)),
  isHeld: false,
  isClose: false,
  tension: 0,
  isBack: false,
  isPushed: false,
  sinceRound: 0,
  isFinished: false,
  steps: 0,
};

export const isRound = ({ grinds }: Car): boolean => grinds === ROUND;
/** It is repaired after its first happy lap. */
export const isRepaired = (car: Car): boolean => isRound(car) && (car.isFinished || car.far >= LAP);

/** The loop that he can take. With round wheels nobody has to pull any more. */
export const gripOf = (car: Car): Grip | null => (isRound(car) ? null : findGrip(car));

/**
 * How high one stands at this place. Nobody runs through the car, only below it when it leaps over him,
 * and at the end of the rope he runs on the spot.
 */
export function floorAt(car: Car, him: Walker, spot: Spot): number {
  const isInCar = (place: Spot) => isInItsRoom(unroll(car.way, place));
  const isCar = car.y - him.y < OVER_HIM && isInCar(spot) && !isInCar(him);
  return isCar || (!isRound(car) && isTooFar(car, him, spot)) ? WALL : groundAt(spot);
}

/** The wheels are round, so nothing holds the rope any more. */
const letGo = (car: Car): Car => ({
  ...car,
  y: 0,
  grinds: ROUND,
  tension: 0,
  rope: tossRope(car.rope),
});

/** One step of a car that he can pull. */
function clatter(car: Car, visitor: Walker): Car {
  const grip = car.isHeld ? gripOf(car) : null;
  const stretch = grip ? stretchOf(grip, visitor) : 0;
  const { hard, isBack } = pullOf(car, visitor, stretch);
  const rest = car.isHeld ? car.tension * Math.max(0, 1 - Math.abs(car.hit)) : 0;
  const tension = rest + ((isBack ? hard : -hard) - rest) * BUILDS;
  const rolled = roll(car, tension, visitor);
  const rolling = isHeldBack(car, visitor, rolled.way) ? { ...car, speed: 0, hit: 0 } : rolled;
  const moved = { ...car, ...rolling, tension, isBack, y: highOf(rolling) };
  if (isRound(moved)) return letGo(moved);
  const rope = moveRope(car.rope, knotOf(moved), drawLoop(car, visitor, stretch));
  return { ...moved, rope, isClose: isCloseTo(rope, visitor) };
}

/** One step of a car with round wheels. */
function enjoy(car: Car, him: Walker): Car {
  const sinceRound = car.sinceRound + 1;
  const rope = sinceRound < ROPE_FLIES ? moveRope(car.rope, null, null) : car.rope;
  return { ...car, ...driveOn(car, him), rope, sinceRound };
}

export function step(car: Car, visitor: Walker, isHeld: boolean): Car {
  const him = meet(car.way, visitor);
  const push = pushOf(him);
  const isPushed = Math.abs(push.x) + Math.abs(push.z) > PUSHED.from;
  // Only the first moment of it shakes the car.
  const kick = isPushed && !car.isPushed ? 1 : 0;
  const speed = car.speed + Math.sign(push.x) * kick * PUSHED.rocks;
  const now = { ...car, isHeld, isPushed, speed, steps: car.steps + 1 };
  const moved = isRound(car) ? enjoy(now, him) : clatter(now, visitor);
  const cabin = shake(car.cabin, seenFrom(standAt(car.way), visitor), {
    tension: moved.tension,
    hit: moved.hit,
    bump: {
      x: Math.sign(push.x) * kick * PUSHED.along,
      z: Math.sign(push.z) * kick * PUSHED.aside,
    },
    pace: wayOf(moved.speed, moved.grinds),
    isTouched: isPushed || isHeld || isRound(moved),
  });
  return { ...moved, cabin };
}

/** The wheels are round at once, and then it drives happily. */
export const finish = (car: Car): Car =>
  isRepaired(car) ? car : { ...(isRound(car) ? car : letGo(car)), isFinished: true };
