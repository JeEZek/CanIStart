import type { Walker } from '../../core/walk.ts';
import { HALF, isInside, STOPS_INSIDE } from '../map.ts';

/** In one step he comes no farther than this. */
const CLOSE = 0.12;
/** Whoever only walks along the wall does not press his nose on it. */
const QUICK = 1.5;
const NOSE_HIGH = 0.75;

interface Touch {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Where he runs into the painted sky in this step, if he does. */
export function touchSky({ x, y, z, speedX, speedZ }: Walker): Touch | null {
  if (!isInside(x, z)) return null;
  const isAtBack = z < CLOSE - STOPS_INSIDE && speedZ < -QUICK;
  if (isAtBack) return { x, y: y + NOSE_HIGH, z: -HALF };
  const isAtSide = Math.abs(x) > STOPS_INSIDE - CLOSE && speedX * Math.sign(x) > QUICK;
  return isAtSide ? { x: Math.sign(x) * HALF, y: y + NOSE_HIGH, z } : null;
}
