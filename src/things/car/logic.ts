import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';

/** It clatters away along the road. */
interface Move {
  readonly from: number;
  readonly to: number;
  /** Quarter turns of the wheels. Whole ones, so that a square wheel lands on a flat side. */
  readonly quarters: number;
  readonly age: number;
}

export interface Car {
  readonly x: number;
  /** Quarter turns that the wheels have made. */
  readonly rolled: number;
  /** How often the corners of the wheels were ground off. */
  readonly grinds: number;
  readonly move: Move | null;
}

export const ROUND = 3;
export const WHEEL = 0.42;
export const ROAD = 10;
/** The middle of the car stays inside of this, so that the whole car stays on the road. */
export const LIMIT = 3.6;
const END = 1.75;
const SIDE = 1.25;
const QUARTER = (WHEEL * Math.PI) / 2;
const SHOVE = { far: 1.5, seconds: 0.38, high: 0.5 };

export const start: Car = { x: 0, rolled: 0, grinds: 0, move: null };

export const isRepaired = (car: Car): boolean => car.grinds === ROUND;

const clamp = (value: number, most: number) => Math.min(most, Math.max(-most, value));

function push(car: Car, { x }: Walker): Car {
  const ahead = x > car.x ? -1 : 1;
  const to = clamp(car.x + ahead * SHOVE.far, LIMIT);
  const quarters = Math.round((to - car.x) / QUARTER);
  return { ...car, move: { from: car.x, to, quarters, age: 0 } };
}

function land(car: Car, move: Move): Car {
  const grinds = Math.min(ROUND, car.grinds + 1);
  return { x: move.to, rolled: car.rolled + move.quarters, grinds, move: null };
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
  const part = Math.min(1, ((move.age + later) * STEP_SECONDS) / SHOVE.seconds);
  const way = 1 - (1 - part) ** 2;
  const ahead = Math.sign(move.to - move.from);
  const clatter = Math.sin(Math.PI * move.quarters * way);
  return {
    x: move.from + (move.to - move.from) * way,
    y: SHOVE.high * Math.abs(clatter),
    tilt: ahead * clatter * SHOVE.high * 0.6,
    rolled: rolled + move.quarters * way,
  };
}

/** One step: it moves on, or it starts because somebody runs into it. */
export function step(car: Car, visitor: Walker): Car {
  const { move } = car;
  if (move) {
    const moved = { ...car, move: { ...move, age: move.age + 1 } };
    return moved.move.age * STEP_SECONDS >= SHOVE.seconds ? land(car, move) : moved;
  }
  const isHit = Math.abs(visitor.x - car.x) < END && Math.abs(visitor.z) < SIDE;
  return isHit ? push(car, visitor) : car;
}
