import { smooth } from '../core/curves.ts';
import type { Circle } from '../core/walk.ts';
import { type Point, SQUARE } from './map.ts';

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

const CORNERS = 140;

/** The edge of the square, once around it. */
export const SQUARE_EDGE: readonly Point[] = Array.from({ length: CORNERS }, (_, i) => {
  const angle = (i / CORNERS) * Math.PI * 2;
  let at: Point = SQUARE;
  for (let out = 0; fromSquare(at.x, at.z) < 0; out += 0.1)
    at = { x: SQUARE.x + Math.sin(angle) * out, z: SQUARE.z + Math.cos(angle) * out };
  return at;
});

/** The square is paved, and so are the roads where they leave it. Farther away more and more stones are missing. */
const PAVED = { all: -3.5, none: 7 };

/** Which part of the cobblestones is still in the ground, so far outside of the square. From 0 to 1. */
export const pavedAt = (away: number): number =>
  1 - smooth((away - PAVED.all) / (PAVED.none - PAVED.all));
