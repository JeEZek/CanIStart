import { mix } from './numbers.ts';

/** A place on the water, seen from the middle of the near end of the lake. */
export interface Spot {
  readonly x: number;
  readonly z: number;
}

/** How high the ground is there. The water lies at height 0. */
export type HeightAt = (x: number, z: number) => number;

export const awayFrom = (one: Spot, other: Spot): number =>
  Math.hypot(one.x - other.x, one.z - other.z);

/** Where somebody looks from here to there, in radians. 0 is along Z. */
export const wayTo = (from: Spot, to: Spot): number => Math.atan2(to.x - from.x, to.z - from.z);

/** So far ahead of somebody who looks there. */
export const ahead = ({ x, z }: Spot, way: number, far: number): Spot => ({
  x: x + Math.sin(way) * far,
  z: z + Math.cos(way) * far,
});

/** This share of the way from one place to another. */
export const between = (from: Spot, to: Spot, share: number): Spot => ({
  x: mix(from.x, to.x, share),
  z: mix(from.z, to.z, share),
});

/** The sign stands in the lake, turned a little to the road. */
export const SIGN_AT = { x: -1.16, y: -0.3, z: -4.72, turn: 0.5 };

/** All fish swim on this long round, and the slices on a shorter one. */
const ROUND = { x: 0.5, z: -0.9, wide: 5, deep: 2.4, slices: 0.75 };
export function onRound(angle: number, isAlive: boolean): Spot {
  const size = isAlive ? 1 : ROUND.slices;
  return {
    x: ROUND.x + Math.sin(angle) * ROUND.wide * size,
    z: ROUND.z + Math.cos(angle) * ROUND.deep * size,
  };
}

/** Farther from the middle of the lake it is too shallow. */
const POOL = { x: 2, z: -1, wide: 8.5, deep: 5.2 };
export function stayInside({ x, z }: Spot): Spot {
  const [right, near] = [(x - POOL.x) / POOL.wide, (z - POOL.z) / POOL.deep];
  const far = Math.max(1, Math.hypot(right, near));
  return { x: POOL.x + (right / far) * POOL.wide, z: POOL.z + (near / far) * POOL.deep };
}
