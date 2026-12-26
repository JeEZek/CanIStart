import { HALF } from '../map.ts';
import { type Eye, sideAt } from './sight.ts';

/** The land is covered with square pieces of turf that are so wide. */
export const TURF = 2;
/** Farther away nobody sees single blades. */
export const SIGHT = 26;
/** Near the camera the grass is thick. `pieces` is how many are in sight at most. */
export const NEAR = { sight: 14, blades: 1500, pieces: 70 };
export const FAR = { blades: 260, pieces: 260 };
/** A piece at the border of the picture still counts, blades are high and lean. */
const BORDER = 1;
/** Closer than this the ground is under the picture. */
const UNDER = 3;

export interface Piece {
  readonly x: number;
  readonly z: number;
  /** How far it is from the camera. */
  readonly away: number;
}

/** The middle points of all pieces that the camera sees, the nearest rows first, so that they hide the others. */
export function turfInSight(eye: Eye): Piece[] {
  const { x, y, z } = eye;
  const seen: Piece[] = [];
  // From high above it is only a green surface.
  if (y > SIGHT) return seen;
  const first = (from: number) => Math.floor(from / TURF) * TURF + TURF / 2;
  const sight = Math.sqrt(SIGHT ** 2 - y ** 2);
  for (let row = first(z - UNDER); row > z - sight - TURF && row > -HALF; row -= TURF) {
    if (row > HALF) continue;
    const side = sideAt(eye, Math.max(0, z - row) + TURF / 2) + BORDER;
    for (let column = first(x - side); column < x + side + TURF / 2; column += TURF) {
      const away = Math.hypot(column - x, row - z);
      if (Math.abs(column) < HALF && away < sight + TURF) seen.push({ x: column, z: row, away });
    }
  }
  return seen;
}
