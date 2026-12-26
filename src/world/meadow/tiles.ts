import { HALF } from '../map.ts';

/** The land is covered with square pieces of turf that are so wide. */
export const TURF = 4;
/** Farther away nobody sees single blades. */
export const SIGHT = 30;
/** Near the camera the grass is thick. `pieces` is how many are in sight at most. */
export const NEAR = { sight: 15, blades: 3000, pieces: 34 };
export const FAR = { blades: 800, pieces: 90 };
/** A piece at the border of the picture still counts, blades are high and lean. */
const BORDER = 3.2;

export interface Eye {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** How far the picture reaches to one side, one meter in front of the camera. */
  readonly wide: number;
}

export interface Piece {
  readonly x: number;
  readonly z: number;
  /** How far it is from the camera. */
  readonly away: number;
}

/** The middle points of all pieces that the camera sees. It always looks to the back, to -Z. */
export function turfInSight({ x, y, z, wide }: Eye): Piece[] {
  const seen: Piece[] = [];
  // From high above it is only a green surface.
  if (y > SIGHT) return seen;
  const first = (from: number) => Math.floor(from / TURF) * TURF + TURF / 2;
  const sight = Math.sqrt(SIGHT ** 2 - y ** 2);
  for (let row = first(z); row > z - sight - TURF && row > -HALF; row -= TURF) {
    if (row > HALF) continue;
    const side = (Math.max(0, z - row) + TURF / 2) * wide + BORDER;
    for (let column = first(x - side); column < x + side + TURF / 2; column += TURF) {
      const away = Math.hypot(column - x, row - z);
      if (Math.abs(column) < HALF && away < sight + TURF) seen.push({ x: column, z: row, away });
    }
  }
  return seen;
}
