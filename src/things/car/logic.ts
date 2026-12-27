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
  /** Quarter turns of the wheels. */
  readonly quarters: number;
  /** Whole turns of the car in the air. */
  readonly flips: number;
  readonly age: number;
}

export interface Car extends Rolling {
  /** How hard somebody pushes it, from -1 to 1. It grows softly, and after every crash from the beginning. */
  readonly effort: number;
  readonly move: Move | null;
  /** Happy drives that are still to come. */
  readonly rides: number;
  /** Kirill has done it himself, so nobody has to wait for the happy drives. */
  readonly isFinished: boolean;
  /** How high it jumps because the visitor stands in the way of a happy drive. */
  readonly lift: number;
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
  rolled: 0,
  speed: 0,
  grinds: 0,
  hit: 0,
  effort: 0,
  move: null,
  rides: 0,
  isFinished: false,
  lift: 0,
};

export const isRound = (car: Car): boolean => car.grinds === ROUND;
export const isRepaired = (car: Car): boolean =>
  isRound(car) && (car.rides === 0 || car.isFinished);

function go(car: Car, kind: Kind, to: number, seconds: number, high: number, flips = 0): Car {
  const quarters = Math.round((to - car.x) / QUARTER);
  return { ...car, move: { kind, from: car.x, to, seconds, high, quarters, flips, age: 0 } };
}

function ride(car: Car): Car {
  const isLast = car.rides === 1;
  if (isLast) return go(car, 'leap', 0, LAST_RIDE.seconds, LAST_RIDE.high, -Math.sign(car.x));
  const to = car.x > 0 ? -LIMIT : LIMIT;
  const seconds = Math.max(RIDE.seconds, Math.abs(to - car.x) / RIDE.speed);
  return go(car, 'ride', to, seconds, 0);
}

function land(car: Car, move: Move): Car {
  const landed = { ...car, x: move.to, rolled: car.rolled + move.quarters, move: null, lift: 0 };
  return { ...landed, rides: car.rides - 1 };
}

interface Pose {
  readonly x: number;
  readonly y: number;
  readonly tilt: number;
  readonly rolled: number;
}

/** Where the car is, `later` steps after its last step. */
export function poseOf(car: Car, later = 0): Pose {
  const { move, x, rolled } = car;
  if (!move) return { x, y: highOf(car), tilt: 0, rolled };
  const part = Math.min(1, ((move.age + later) * STEP_SECONDS) / move.seconds);
  const way = smooth(part);
  const ahead = Math.sign(move.to - move.from);
  return {
    x: move.from + (move.to - move.from) * way,
    y: car.lift + move.high * arc(part),
    tilt: move.flips * Math.PI * 2 * way + ahead * car.lift * 0.15,
    rolled: rolled + move.quarters * way,
  };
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

/** The wheels are round, so it can drive. */
const setFree = (car: Car): Car => ({ ...car, grinds: ROUND, speed: 0, rides: RIDES });

/** One step of a car that somebody can push. */
function clatter(car: Car, visitor: Walker): Car {
  const rest = car.effort * Math.max(0, 1 - Math.abs(car.hit));
  const effort = rest + (pushOf(car.x, visitor).x - rest) * BUILDS;
  const moved = { ...car, ...roll(car, effort, visitor), effort };
  return isRound(moved) ? setFree(moved) : moved;
}

/** One step: it drives happily, or somebody pushes it. */
export function step(car: Car, visitor: Walker): Car {
  const { move } = car;
  if (!isRound(car)) return clatter(car, visitor);
  if (!move) return car.rides > 0 ? ride(car) : car;
  const moved = { ...car, move: { ...move, age: move.age + 1 } };
  if (moved.move.age * STEP_SECONDS >= move.seconds) return land(car, move);
  return move.kind === 'ride' ? { ...moved, lift: liftOver(poseOf(moved).x, visitor) } : moved;
}

/** The wheels are round at once, and then it drives happily. */
export function finish(car: Car): Car {
  if (isRepaired(car)) return car;
  return { ...(isRound(car) ? car : setFree(car)), isFinished: true };
}
