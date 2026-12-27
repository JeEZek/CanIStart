import type { Point } from '../../core/grab.ts';
import { bodyAt, endOf, LEAP_STEPS, type Leap } from './leap.ts';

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
  /** Its two ends. One can take it by its tail, and then the tail goes where his hands go. */
  readonly tail: Point;
  readonly nose: Point;
  /** How tired it is of pulling, from 0 to 1. */
  readonly tired: number;
  /** 1 when somebody has just touched it, then less and less. */
  readonly fright: number;
  /** It is in the air. */
  readonly leap: Leap | null;
  /** Steps since it fell back into the water. */
  readonly landed: number;
}

/** From its middle to its nose, and to its tail. */
export const HALF = 0.5;
/** Farther out it is too shallow. */
const POOL = 5.4;
/** So quickly its ends come to his hands, or back to where they belong. */
const CATCHES = 0.35;

/** A point seen from somebody who stands in the lake: ahead of him, to his left, and above the water. */
export const seenFrom = ({ x, z, turn }: Place, ahead: number, aside = 0, high = 0): Point => ({
  x: x + Math.sin(turn) * ahead + Math.cos(turn) * aside,
  y: high,
  z: z + Math.cos(turn) * ahead - Math.sin(turn) * aside,
});

export const onCircle = (circle: number, angle: number): Point =>
  seenFrom({ x: 0, z: 0, turn: angle }, circle);

export function stayInPool({ x, z }: Point): Point {
  const far = Math.max(1, Math.hypot(x, z) / POOL);
  return { x: x / far, y: 0, z: z / far };
}

export const steer = (from: number, to: number, how: number): number =>
  from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * how;

export const follow = (end: Point, to: Point): Point => ({
  x: end.x + (to.x - end.x) * CATCHES,
  y: end.y + (to.y - end.y) * CATCHES,
  z: end.z + (to.z - end.z) * CATCHES,
});

/** In the air it becomes what it should have been from the beginning. */
export function fly(fish: Fish, before: Leap): Fish {
  const leap = { ...before, age: before.age + 1 };
  const body = bodyAt(leap);
  const { x, z } = body.middle;
  if (leap.age < LEAP_STEPS) {
    const isAlive = fish.isAlive || leap.age * 2 >= LEAP_STEPS;
    return { ...fish, x, z, isAlive, leap, tail: endOf(body, -1), nose: endOf(body, 1) };
  }
  const from = leap.from.middle;
  const place = { x, z, turn: Math.atan2(x - from.x, z - from.z) };
  const [tail, nose] = [seenFrom(place, -HALF), seenFrom(place, HALF)];
  return { ...fish, ...place, tail, nose, leap: null, landed: 0 };
}
