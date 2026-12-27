import { type Grip, stretchOf } from '../../core/grab.ts';
import type { Walker } from '../../core/walk.ts';
import { type Cabin, QUIET, shake } from './cabin.ts';
import { drawLoop, findGrip, isCloseTo, isTooFar, knotOf } from './loop.ts';
import { isOver, placeOf, type Ride, rise, startRide } from './rides.ts';
import { groundAt, isInItsRoom, pushOf, type Spot, seenFrom, standAt, WALL } from './road.ts';
import { highOf, ROUND, type Rolling, roll, wayOf } from './rolling.ts';
import { layRope, moveRope, type Rope, tossRope } from './rope.ts';

export interface Car extends Rolling {
  /** How high it is above the road, and how far it is turned over in the air, in radians. */
  readonly y: number;
  readonly tilt: number;
  readonly cabin: Cabin;
  readonly rope: Rope;
  /** He holds the loop, or he is so close that he can take it. */
  readonly isHeld: boolean;
  readonly isClose: boolean;
  /** How hard the rope pulls, from -1 to 1. It grows softly, and after every crash from the beginning. */
  readonly tension: number;
  /** It is pulled to the right, where it came from. */
  readonly isBack: boolean;
  /** Somebody runs into it. */
  readonly isPushed: boolean;
  /** So many steps ago the wheels got round and the rope came off. */
  readonly sinceRound: number;
  readonly ride: Ride | null;
  /** How high it jumps because he stands in its way. */
  readonly lift: number;
  /** Happy drives that are still to come. */
  readonly rides: number;
  /** Kirill has done it himself, so nobody has to wait for the happy drives. */
  readonly isFinished: boolean;
  readonly steps: number;
}

/** It is parked at the right end of its road, so there is room to pull it to the left. */
const PARKED = { way: 3, y: 0 };
/** So softly the rope gets tight. */
const BUILDS = 0.05;
/** The car would rather roll ahead. It only rolls back for somebody who is so much farther to the right than the bumper. */
const BACKWARDS = { from: 1.2, until: 0.4 };
/** When somebody runs into the car so fast, its wheels rock, and its body leans away from him. */
const PUSHED = { from: 1.5, rocks: 1, along: 1.4, aside: 1.8 };
const RIDES = 3;
/** So hard it comes down after its last leap. */
const LANDS = 3;

export const start: Car = {
  ...PARKED,
  tilt: 0,
  rolled: 0,
  speed: 0,
  grinds: 0,
  hit: 0,
  cabin: QUIET,
  rope: layRope(knotOf(PARKED)),
  isHeld: false,
  isClose: false,
  tension: 0,
  isBack: false,
  isPushed: false,
  sinceRound: 0,
  ride: null,
  lift: 0,
  rides: 0,
  isFinished: false,
  steps: 0,
};

export const isRound = ({ grinds }: Car): boolean => grinds === ROUND;
/** As long as it drives happily, nothing of it stands in the way. */
const isDriving = ({ rides, ride }: Car): boolean => rides > 0 || ride !== null;
export const isRepaired = (car: Car): boolean =>
  isRound(car) && (car.isFinished || !isDriving(car));

/** The loop that he can take. With round wheels nobody has to pull any more. */
export const gripOf = (car: Car): Grip | null => (isRound(car) ? null : findGrip(car));

/** How high one stands at this place. Nobody runs through the car, and at the end of the rope he runs on the spot. */
export function floorAt(car: Car, him: Spot, spot: Spot): number {
  const isCar = !isDriving(car) && isInItsRoom(seenFrom(standAt(car.way), spot));
  return isCar || (!isRound(car) && isTooFar(car, him, spot)) ? WALL : groundAt(spot);
}

/** The wheels are round, so nothing holds the rope any more. */
const letGo = (car: Car): Car => ({
  ...car,
  y: 0,
  grinds: ROUND,
  tension: 0,
  rope: tossRope(car.rope),
  rides: RIDES,
});

/** One step of a car that he can pull. */
function clatter(car: Car, visitor: Walker): Car {
  const grip = car.isHeld ? gripOf(car) : null;
  const stretch = grip ? stretchOf(grip, visitor) : 0;
  const isBack = visitor.x - knotOf(car).at.x > (car.isBack ? BACKWARDS.until : BACKWARDS.from);
  const side = isBack ? 1 : -1;
  const rest = car.isHeld ? car.tension * Math.max(0, 1 - Math.abs(car.hit)) : 0;
  const tension = rest + (stretch * side - rest) * BUILDS;
  const rolling = roll(car, tension, visitor);
  const moved = { ...car, ...rolling, tension, isBack, y: highOf(rolling) };
  if (isRound(moved)) return letGo(moved);
  const rope = moveRope(car.rope, knotOf(moved), drawLoop(car, visitor, stretch));
  return { ...moved, rope, isClose: isCloseTo(rope, visitor) };
}

/** One step of a car with round wheels. */
function enjoy(car: Car, visitor: Walker): Car {
  const { way, speed, ride, rides } = car;
  const rope = moveRope(car.rope, null, null);
  const free = { ...car, rope, speed: 0, hit: 0, sinceRound: car.sinceRound + 1 };
  if (ride && !isOver(ride)) {
    const later = { ...ride, age: ride.age + 1 };
    const place = placeOf(later, visitor, car.lift);
    const rolled = car.rolled + (place.way - way) / wayOf(1, ROUND);
    return { ...free, ...place, rolled, ride: later };
  }
  const hit = ride && ride.high > 0 ? LANDS * Math.sign(ride.to - ride.from) : 0;
  // If somebody has run under it, it leaps once more.
  const left = ride && rides === 0 && isInItsRoom(seenFrom(standAt(way), visitor)) ? 1 : rides;
  if (left === 0) {
    const lift = rise(car.lift, 0);
    return { ...free, hit, lift, y: lift, tilt: 0, ride: null };
  }
  const side = Math.sign(speed) || (way > 0 ? -1 : 1);
  return { ...free, hit, ride: startRide(way, side, left === 1, visitor), rides: left - 1 };
}

export function step(car: Car, visitor: Walker, isHeld: boolean): Car {
  const him = { ...visitor, ...seenFrom(standAt(car.way), visitor) };
  const push = pushOf(him);
  const isPushed = Math.abs(push.x) + Math.abs(push.z) > PUSHED.from;
  // Only the first moment of it shakes the car.
  const kick = isPushed && !car.isPushed ? 1 : 0;
  const speed = car.speed + Math.sign(push.x) * kick * PUSHED.rocks;
  const now = { ...car, isHeld, isPushed, speed, steps: car.steps + 1 };
  const moved = isRound(car) ? enjoy(now, visitor) : clatter(now, visitor);
  const cabin = shake(car.cabin, him, {
    tension: moved.tension,
    hit: moved.hit,
    bump: {
      x: Math.sign(push.x) * kick * PUSHED.along,
      z: Math.sign(push.z) * kick * PUSHED.aside,
    },
    isTouched: isPushed || isHeld || isRound(moved),
  });
  return { ...moved, cabin };
}

/** The wheels are round at once, and then it drives happily. */
export const finish = (car: Car): Car =>
  isRepaired(car) ? car : { ...(isRound(car) ? car : letGo(car)), isFinished: true };
