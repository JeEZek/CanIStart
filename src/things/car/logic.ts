import type { Walker } from '../../core/walk.ts';
import { isOver, placeOf, type Ride, rise, startRide } from './rides.ts';
import { isInside, pushOf, ROOM, type Spot, WALL } from './road.ts';
import { highOf, ROUND, type Rolling, roll, wayOf } from './rolling.ts';

export interface Car extends Rolling {
  /** How high it is above the road, and how far it is turned over in the air, in radians. */
  readonly y: number;
  readonly tilt: number;
  /** How hard somebody pushes it, from -1 to 1. It grows softly, and after every crash from the beginning. */
  readonly effort: number;
  readonly ride: Ride | null;
  /** How high it jumps because he stands in its way. */
  readonly lift: number;
  /** Happy drives that are still to come. */
  readonly rides: number;
  /** Kirill has done it himself, so nobody has to wait for the happy drives. */
  readonly isFinished: boolean;
}

/** So softly he begins to push. */
const BUILDS = 0.055;
const RIDES = 3;

export const start: Car = {
  x: 0,
  y: 0,
  tilt: 0,
  rolled: 0,
  speed: 0,
  grinds: 0,
  hit: 0,
  effort: 0,
  ride: null,
  lift: 0,
  rides: 0,
  isFinished: false,
};

export const isRound = ({ grinds }: Car): boolean => grinds === ROUND;
/** As long as it drives happily, nothing of it stands in the way. */
export const isDriving = ({ rides, ride }: Car): boolean => rides > 0 || ride !== null;
export const isRepaired = (car: Car): boolean =>
  isRound(car) && (car.isFinished || !isDriving(car));

/** How high one stands at this place. Nobody runs through the car. */
export const floorAt = (car: Car, spot: Spot): number =>
  !isDriving(car) && isInside(ROOM, car.x, spot) ? WALL : Number.NEGATIVE_INFINITY;

/** The wheels are round, so it can drive. */
const setFree = (car: Car): Car => ({ ...car, y: 0, grinds: ROUND, rides: RIDES });

/** One step of a car that somebody can push. */
function clatter(car: Car, visitor: Walker): Car {
  const rest = car.effort * Math.max(0, 1 - Math.abs(car.hit));
  const effort = rest + (pushOf(car.x, visitor).x - rest) * BUILDS;
  const rolling = roll(car, effort, visitor);
  const moved = { ...car, ...rolling, effort, y: highOf(rolling) };
  return isRound(moved) ? setFree(moved) : moved;
}

/** One step of a car with round wheels. */
function enjoy(car: Car, visitor: Walker): Car {
  const { x, speed, ride, rides } = car;
  const free = { ...car, speed: 0 };
  if (ride && !isOver(ride)) {
    const later = { ...ride, age: ride.age + 1 };
    const place = placeOf(later, visitor, car.lift);
    const rolled = car.rolled + (place.x - x) / wayOf(1, ROUND);
    return { ...free, ...place, rolled, ride: later };
  }
  // If somebody has run under it, it leaps once more.
  const left = ride && rides === 0 && isInside(ROOM, x, visitor) ? 1 : rides;
  if (left === 0) {
    const lift = rise(car.lift, 0);
    return { ...free, lift, y: lift, tilt: 0, ride: null };
  }
  const side = Math.sign(speed) || (x > 0 ? -1 : 1);
  return { ...free, ride: startRide(x, side, left === 1, visitor), rides: left - 1 };
}

export const step = (car: Car, visitor: Walker): Car =>
  isRound(car) ? enjoy(car, visitor) : clatter(car, visitor);

/** The wheels are round at once, and then it drives happily. */
export const finish = (car: Car): Car =>
  isRepaired(car) ? car : { ...(isRound(car) ? car : setFree(car)), isFinished: true };
