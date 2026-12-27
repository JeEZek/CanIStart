import { arc, smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { isInside, LIMIT, pushOf, ROOM, type Spot, WALL } from './road.ts';
import { highOf, ROUND, type Rolling, roll, WHEEL } from './rolling.ts';

/** ride: drives along the road, leap: turns over in the air. */
type Kind = 'leap' | 'ride';

interface Move {
  readonly kind: Kind;
  readonly from: number;
  readonly to: number;
  readonly seconds: number;
  readonly high: number;
  /** Whole turns of the car in the air. */
  readonly flips: number;
  readonly age: number;
}

export interface Car extends Rolling {
  /** How high it is above the road, and how far it is turned over in the air, in radians. */
  readonly y: number;
  readonly tilt: number;
  /** How hard somebody pushes it, from -1 to 1. It grows softly, and after every crash from the beginning. */
  readonly effort: number;
  readonly move: Move | null;
  /** Happy drives that are still to come. */
  readonly rides: number;
  /** Kirill has done it himself, so nobody has to wait for the happy drives. */
  readonly isFinished: boolean;
}

const QUARTER = (WHEEL * Math.PI) / 2;
/** So softly he begins to push. */
const BUILDS = 0.055;
const RIDES = 3;
const RIDE = { speed: 7, seconds: 0.5 };
const LAST_RIDE = { seconds: 0.9, high: 2.4 };
/** Over somebody on the road it begins to rise so far before him. */
const OVER_HIM = { high: 1.5, before: 3.55, rises: 1.6, beside: 2.05, falls: 0.8 };

export const start: Car = {
  x: 0,
  y: 0,
  tilt: 0,
  rolled: 0,
  speed: 0,
  grinds: 0,
  hit: 0,
  effort: 0,
  move: null,
  rides: 0,
  isFinished: false,
};

export const isRound = (car: Car): boolean => car.grinds === ROUND;
export const isRepaired = (car: Car): boolean =>
  isRound(car) && (car.rides === 0 || car.isFinished);

const go = (car: Car, kind: Kind, to: number, seconds: number, high: number, flips = 0): Car => ({
  ...car,
  move: { kind, from: car.x, to, seconds, high, flips, age: 0 },
});

function ride(car: Car): Car {
  const isLast = car.rides === 1;
  if (isLast) return go(car, 'leap', 0, LAST_RIDE.seconds, LAST_RIDE.high, -Math.sign(car.x));
  const to = car.x > 0 ? -LIMIT : LIMIT;
  const seconds = Math.max(RIDE.seconds, Math.abs(to - car.x) / RIDE.speed);
  return go(car, 'ride', to, seconds, 0);
}

/** How high one stands at this place. Nobody runs through the car. But if it lands on somebody, he gets out from under it. */
export function floorAt({ x, rides }: Car, him: Spot, spot: Spot): number {
  const isCar = rides === 0 && isInside(ROOM, x, spot) && !isInside(ROOM, x, him);
  return isCar ? WALL : Number.NEGATIVE_INFINITY;
}

/** On a happy drive it jumps over a visitor who stands on the road. */
function liftOver(x: number, visitor: Walker): number {
  const { high, before, rises, beside, falls } = OVER_HIM;
  const near = smooth((before - Math.abs(visitor.x - x)) / rises);
  return high * near * smooth((beside - Math.abs(visitor.z)) / falls);
}

/** One step of a happy drive. */
function goOn(car: Car, move: Move, visitor: Walker): Car {
  const { kind, from, to, seconds, high, flips } = move;
  const age = move.age + 1;
  const part = (age * STEP_SECONDS) / seconds;
  if (part >= 1) return { ...car, x: to, y: 0, tilt: 0, move: null, rides: car.rides - 1 };
  const x = from + (to - from) * smooth(part);
  const lift = kind === 'ride' ? liftOver(x, visitor) : 0;
  return {
    ...car,
    x,
    y: lift + high * arc(part),
    tilt: flips * Math.PI * 2 * smooth(part) + Math.sign(to - from) * lift * 0.15,
    rolled: car.rolled + (x - car.x) / QUARTER,
    move: { ...move, age },
  };
}

/** The wheels are round, so it can drive. */
const setFree = (car: Car): Car => ({ ...car, y: 0, grinds: ROUND, speed: 0, rides: RIDES });

/** One step of a car that somebody can push. */
function clatter(car: Car, visitor: Walker): Car {
  const rest = car.effort * Math.max(0, 1 - Math.abs(car.hit));
  const effort = rest + (pushOf(car.x, visitor).x - rest) * BUILDS;
  const rolling = roll(car, effort, visitor);
  const moved = { ...car, ...rolling, effort, y: highOf(rolling) };
  return isRound(moved) ? setFree(moved) : moved;
}

/** One step: it drives happily, or somebody pushes it. */
export function step(car: Car, visitor: Walker): Car {
  if (!isRound(car)) return clatter(car, visitor);
  if (car.move) return goOn(car, car.move, visitor);
  return car.rides > 0 ? ride(car) : car;
}

/** The wheels are round at once, and then it drives happily. */
export function finish(car: Car): Car {
  if (isRepaired(car)) return car;
  return { ...(isRound(car) ? car : setFree(car)), isFinished: true };
}
