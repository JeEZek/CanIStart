import { HALF } from '../map.ts';
import { type Eye, sideAt } from './sight.ts';
import { placeOf, SIDE, type Soil } from './soil.ts';

/** The land is covered with square pieces of turf that are so wide. */
export const TURF = 2;
/** Farther away nobody sees single blades. */
export const SIGHT = 34;
/** So many blades has a piece of turf near the camera. */
export const BLADES = 1200;
/** Up to here all of them grow. Farther away there are fewer, and each of them is wider. */
export const FULL = 10;
/** How quickly the blades get fewer. */
export const THINS = 2.5;
/** From the middle of a piece to its corner. */
const CORNER = TURF * Math.SQRT1_2;
/** A piece at the border of the picture still counts, blades are high and lean. */
const BORDER = 1;

/** Which part of the blades still grows so far from the camera. The graphics card calculates the same. */
export const keepsAt = (away: number): number => Math.min(1, (FULL / away) ** THINS);

/** Pieces from this distance on need no more blades than this part. */
export const LEVELS = [0, 13, 15.5, 18.5, 22, 27].map((from) => ({
  from,
  part: from === 0 ? 1 : keepsAt(from - CORNER),
}));

export interface Piece {
  readonly x: number;
  readonly z: number;
  /** How far it is from the camera. */
  readonly away: number;
}

/** The middle points of all pieces that the camera sees, the nearest rows first, so that they hide the others. */
export function turfInSight(eye: Eye): Piece[] {
  const { x, y, z, begins } = eye;
  const seen: Piece[] = [];
  // From high above it is only a green surface.
  if (y > SIGHT) return seen;
  const first = (from: number) => Math.floor(from / TURF) * TURF + TURF / 2;
  const sight = Math.sqrt(SIGHT ** 2 - y ** 2);
  for (let row = first(z - begins); row > z - sight - TURF && row > -HALF; row -= TURF) {
    if (row > HALF) continue;
    const side = sideAt(eye, Math.max(0, z - row) + TURF / 2) + BORDER;
    for (let column = first(x - side); column < x + side + TURF / 2; column += TURF) {
      const away = Math.hypot(column - x, row - z);
      if (Math.abs(column) < HALF && away < sight + TURF) seen.push({ x: column, z: row, away });
    }
  }
  return seen;
}

/** Tells whether at least one blade grows on a piece of turf. */
export function findGreen({ grass }: Soil): (piece: Piece) => boolean {
  const all = (HALF * 2) / TURF;
  const isGreen = new Uint8Array(all * all);
  const pieceOf = (x: number, z: number) =>
    Math.floor((z + HALF) / TURF) * all + Math.floor((x + HALF) / TURF);
  for (let at = 0; at < grass.length; at++)
    if ((grass[at] ?? 0) > 0)
      isGreen[pieceOf(placeOf(at % SIDE), placeOf(Math.floor(at / SIDE)))] = 1;
  return ({ x, z }) => isGreen[pieceOf(x, z)] === 1;
}
