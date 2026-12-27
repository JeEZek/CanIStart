import { arc } from '../../core/curves.ts';
import type { Point } from '../../core/grab.ts';

/** How something lies in the water or in the air. */
interface Body {
  readonly middle: Point;
  /** Where its nose points, seen from above, in radians. 0 is along Z. */
  readonly way: number;
  /** How far its nose points up. */
  readonly tilt: number;
}

/** A jump out of the water and back into it. */
export interface Leap {
  readonly from: Body;
  readonly to: Body;
  /** So many steps ago it left the water. */
  readonly age: number;
}

export const LEAP_STEPS = 66;
const HIGH = 2.7;
/** So steep it dives back into the water. */
const DIVES = 1.1;

/** The way from one point to another, seen from above. Whoever looks along `before` does not turn the long way round. */
function wayTo(from: Point, to: Point, before: number): number {
  const way = Math.atan2(to.x - from.x, to.z - from.z) - before;
  return before + Math.atan2(Math.sin(way), Math.cos(way));
}

/** It jumps by itself: first its nose goes up, then over its back, and it dives in where it wants to be. */
export function jumpUp(from: Body, middle: Point): Leap {
  const way = wayTo(from.middle, middle, from.way);
  return { from, to: { middle, way, tilt: Math.PI * 2 - DIVES }, age: 0 };
}

/** How it lies in the air, `share` of the way to the next step. */
export function bodyAt({ from, to, age }: Leap, share = 0): Body {
  const part = Math.min(1, (age + share) / LEAP_STEPS);
  const mix = (one: number, other: number) => one + (other - one) * part;
  return {
    middle: {
      x: mix(from.middle.x, to.middle.x),
      y: mix(from.middle.y, to.middle.y) + arc(part) * HIGH,
      z: mix(from.middle.z, to.middle.z),
    },
    way: mix(from.way, to.way),
    tilt: mix(from.tilt, to.tilt),
  };
}
