import { arc, smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { isInside, LIMIT, pushOf, ROOM, type Spot, WALL } from './road.ts';

/** shove: clatters away along the road, leap: jumps over the visitor, ride: drives by itself. */
type Kind = 'shove' | 'leap' | 'ride';

interface Move {
  readonly kind: Kind;
  readonly from: number;
  readonly to: number;
  readonly seconds: number;
  readonly high: number;
  /** Quarter turns of the wheels. Whole ones, so that a square wheel lands on a flat side. */
  readonly quarters: number;
  /** Whole turns of the car in the air. */
  readonly flips: number;
  readonly age: number;
}

export interface Car {
  readonly x: number;
  /** Quarter turns that the wheels have made. */
  readonly rolled: number;
  /** How often the corners of the wheels were ground off. */
  readonly grinds: number;
  readonly move: Move | null;
  /** Happy drives that are still to come. */
  readonly rides: number;
  /** Kirill has done it himself, so nobody has to wait for the happy drives. */
  readonly isFinished: boolean;
  /** How high it jumps because the visitor stands in the way of a happy drive. */
  readonly lift: number;
}

export const ROUND = 6;
export const WHEEL = 0.42;
const END = 1.75;
const SIDE = 1.25;
const TOO_CLOSE = 0.7;
const QUARTER = (WHEEL * Math.PI) / 2;
/** Hit from the side it hops over him to where there is more room. */
const HOP = { far: 2.6, seconds: 0.6, high: 1.6 };
/** At the end of the road it turns over in the air and lands behind him. */
const FLIP = { behind: END + 1.3, seconds: 0.9, high: 2.6 };
/** With every grind the wheels are rounder: it goes further and clatters less. */
const SHOVE = { far: 1.5, farther: 0.12, seconds: 0.38, high: 0.5, lower: 0.06 };
const ROLL = { far: 3.4, seconds: 0.8 };
const RIDES = 3;
const RIDE = { speed: 7, seconds: 0.5 };
const LAST_RIDE = { seconds: 0.9, high: 2.4 };
/** Over somebody on the road it begins to rise so far before him. */
const OVER_HIM = { high: 1.5, before: END + 1.8, rises: 1.6, beside: SIDE + 0.8, falls: 0.8 };

export const start: Car = {
  x: 0,
  rolled: 0,
  grinds: 0,
  move: null,
  rides: 0,
  isFinished: false,
  lift: 0,
};

export const isRound = (car: Car): boolean => car.grinds === ROUND;
export const isRepaired = (car: Car): boolean =>
  isRound(car) && (car.rides === 0 || car.isFinished);

const clamp = (value: number, most: number) => Math.min(most, Math.max(-most, value));

function go(car: Car, kind: Kind, to: number, seconds: number, high: number, flips = 0): Car {
  const quarters = Math.round((to - car.x) / QUARTER);
  return { ...car, move: { kind, from: car.x, to, seconds, high, quarters, flips, age: 0 } };
}

/** Nobody can stop the visitor, so the car always gets out of his way. */
function push(car: Car, { x, z }: Walker): Car {
  const ahead = x > car.x ? -1 : 1;
  if (Math.abs(z) / SIDE > Math.abs(x - car.x) / END) {
    const isFree = LIMIT - ahead * car.x > TOO_CLOSE;
    const to = clamp(car.x + (isFree ? ahead : -ahead) * HOP.far, LIMIT);
    return go(car, 'leap', to, HOP.seconds, HOP.high);
  }
  if (LIMIT - ahead * car.x < TOO_CLOSE) {
    const to = clamp(x - ahead * FLIP.behind, LIMIT);
    return go(car, 'leap', to, FLIP.seconds, FLIP.high, -ahead);
  }
  if (isRound(car)) {
    return go(car, 'shove', clamp(car.x + ahead * ROLL.far, LIMIT), ROLL.seconds, 0);
  }
  const far = SHOVE.far + car.grinds * SHOVE.farther;
  const high = SHOVE.high - car.grinds * SHOVE.lower;
  return go(car, 'shove', clamp(car.x + ahead * far, LIMIT), SHOVE.seconds, high);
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
  if (car.rides > 0) return { ...landed, rides: car.rides - 1 };
  if (isRound(car)) return landed;
  const grinds = car.grinds + 1;
  return { ...landed, grinds, rides: grinds === ROUND ? RIDES : 0 };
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
  if (!move) return { x, y: 0, tilt: 0, rolled };
  const part = Math.min(1, ((move.age + later) * STEP_SECONDS) / move.seconds);
  const way = move.kind === 'shove' ? 1 - (1 - part) ** 2 : smooth(part);
  const ahead = Math.sign(move.to - move.from);
  const clatter = Math.sin(Math.PI * move.quarters * way);
  const isShove = move.kind === 'shove';
  return {
    x: move.from + (move.to - move.from) * way,
    y: car.lift + move.high * (isShove ? Math.abs(clatter) : arc(part)),
    tilt: isShove
      ? ahead * clatter * move.high * 0.6
      : move.flips * Math.PI * 2 * smooth(part) + ahead * car.lift * 0.15,
    rolled: rolled + move.quarters * way,
  };
}

/** How high one stands at this place. Nobody runs through the car. But if it lands on somebody, he gets out from under it. */
export function floorAt(car: Car, him: Spot, spot: Spot): number {
  const { x } = poseOf(car);
  const isAway = car.rides > 0 || car.move?.kind === 'leap';
  const isCar = !isAway && isInside(ROOM, x, spot) && !isInside(ROOM, x, him);
  return isCar ? WALL : Number.NEGATIVE_INFINITY;
}

/** On a happy drive it jumps over a visitor who stands on the road. */
function liftOver(x: number, visitor: Walker): number {
  const { high, before, rises, beside, falls } = OVER_HIM;
  const near = smooth((before - Math.abs(visitor.x - x)) / rises);
  return high * near * smooth((beside - Math.abs(visitor.z)) / falls);
}

/** One step: it moves on, or it starts because somebody runs into it. */
export function step(car: Car, visitor: Walker): Car {
  const { move } = car;
  if (move) {
    const moved = { ...car, move: { ...move, age: move.age + 1 } };
    if (moved.move.age * STEP_SECONDS >= move.seconds) return land(car, move);
    return move.kind === 'ride' ? { ...moved, lift: liftOver(poseOf(moved).x, visitor) } : moved;
  }
  if (car.rides > 0) return ride(car);
  const hit = pushOf(car.x, visitor);
  const isHit = hit.x !== 0 || hit.z !== 0 || isInside(ROOM, car.x, visitor);
  return isHit ? push(car, visitor) : car;
}

/** The wheels are round at once. It ends the move it is in, and then it drives happily. */
export function finish(car: Car): Car {
  if (isRepaired(car)) return car;
  return { ...car, grinds: ROUND, rides: isRound(car) ? car.rides : RIDES, isFinished: true };
}
