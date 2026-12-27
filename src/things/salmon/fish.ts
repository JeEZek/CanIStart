import type { Point } from '../../core/grab.ts';
import { bodyAt, LEAP_STEPS, type Leap } from './leap.ts';

/** Where something is in the lake and where it looks, in radians. 0 is along Z. */
interface Place {
  readonly x: number;
  readonly z: number;
  readonly turn: number;
}

/** One of those that swim in the lake: first it is a slice, then a living fish. */
export interface Fish extends Place {
  /** Its place on the circle that it would like to swim. */
  readonly angle: number;
  readonly isAlive: boolean;
  /** It is in the air. */
  readonly leap: Leap | null;
  /** Steps since it fell back into the water. */
  readonly landed: number;
}

/** Farther out it is too shallow. */
const POOL = 5.4;

/** A point so far ahead of somebody who is in the lake. */
export const seenFrom = ({ x, z, turn }: Place, ahead: number): Point => ({
  x: x + Math.sin(turn) * ahead,
  y: 0,
  z: z + Math.cos(turn) * ahead,
});

export const onCircle = (circle: number, angle: number): Point =>
  seenFrom({ x: 0, z: 0, turn: angle }, circle);

export function stayInPool({ x, z }: Point): Point {
  const far = Math.max(1, Math.hypot(x, z) / POOL);
  return { x: x / far, y: 0, z: z / far };
}

export const steer = (from: number, to: number, how: number): number =>
  from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * how;

/** In the air it becomes what it should have been from the beginning. */
export function fly(fish: Fish, before: Leap): Fish {
  const leap = { ...before, age: before.age + 1 };
  const { x, z } = bodyAt(leap).middle;
  if (leap.age < LEAP_STEPS) {
    const isAlive = fish.isAlive || leap.age * 2 >= LEAP_STEPS;
    return { ...fish, x, z, isAlive, leap };
  }
  const from = leap.from.middle;
  return { ...fish, x, z, turn: Math.atan2(x - from.x, z - from.z), leap: null, landed: 0 };
}
