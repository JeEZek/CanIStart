import type { Point } from '../../core/grab.ts';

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
  /** Steps since it left the water, null while it swims. */
  readonly leap: number | null;
  /** Steps since it fell back into the water. */
  readonly landed: number;
}

/** Farther out it is too shallow. */
const POOL = 4.3;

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
