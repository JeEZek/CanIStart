import type { Circle } from '../core/walk.ts';
import { SQUARE } from './map.ts';

/** The square has a terrace at its left side. */
const TERRACE: Circle = { x: -12.6, z: 5.6, radius: 4.8 };
/** Nobody has drawn the square with a compass. */
const CROOKED = (angle: number) => 0.45 * Math.sin(angle * 3 + 1) + 0.3 * Math.sin(angle * 5);

/** How far a point is outside of the square. On the square it is below 0. */
export function fromSquare(x: number, z: number): number {
  return Math.min(
    ...[SQUARE, TERRACE].map((part) => {
      const crooked = CROOKED(Math.atan2(x - part.x, z - part.z));
      return Math.hypot(x - part.x, z - part.z) - part.radius - crooked;
    }),
  );
}
