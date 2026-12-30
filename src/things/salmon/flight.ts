import type { Point } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { mix } from './numbers.ts';

/** A throw or a leap from one point to another. */
export interface Flight {
  readonly from: Point;
  readonly to: Point;
  /** The height of its highest point. */
  readonly peak: number;
  /** So many steps it takes, and so many of them are over. */
  readonly long: number;
  readonly age: number;
}

/** Slower than this nothing flies, or it would stand upright in the air. In meters per second. */
const SLOWEST = 0.5;

/** Where it is now, and how steeply it goes up or down, in radians. It is at its end just in time. */
export function thrownAt({ from, to, peak, long, age }: Flight): Point & { steep: number } {
  const [rises, falls] = [2 * (peak - from.y), 2 * (peak - to.y)];
  const all = long * STEP_SECONDS;
  const gravity = ((Math.sqrt(rises) + Math.sqrt(falls)) / all) ** 2;
  const up = Math.sqrt(gravity * rises);
  const seconds = age * STEP_SECONDS;
  const flat = Math.hypot(to.x - from.x, to.z - from.z) / all;
  return {
    x: mix(from.x, to.x, age / long),
    y: from.y + up * seconds - (gravity * seconds ** 2) / 2,
    z: mix(from.z, to.z, age / long),
    steep: Math.atan2(up - gravity * seconds, Math.max(SLOWEST, flat)),
  };
}
