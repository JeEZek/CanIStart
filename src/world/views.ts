import type { Circle } from '../core/walk.ts';
import { STANDS } from './camera.ts';
import { HALF, type Point } from './map.ts';
import { ROADS } from './roads.ts';

/** The camera stands so far behind the visitor and always looks to the back. */
export const BEHIND = STANDS.behind;
/** So far to each side the picture reaches, one meter in front of the camera. On a phone it is less. */
const WIDE = 0.56;
/** What is nearer to it than this, one sees at most from above. */
const NEAR = 4;
/** So far from the camera one reads what stands somewhere, in the middle of the picture. Something large sooner. */
const READS = { from: 9.5, to: 20, wide: WIDE * 0.7 };
const SEES_LARGE = { from: 9.5, to: 26, wide: WIDE * 0.85 };
const LARGE = 4.5;

/** Does somebody who stands at `from` see this place, not farther than `far` from the camera? */
export function isInPicture(from: Point, place: Point, far: number, wide = WIDE): boolean {
  const ahead = from.z + BEHIND - place.z;
  return ahead > NEAR && ahead < far && Math.abs(place.x - from.x) < ahead * wide;
}

/** Is it so near to the middle of his picture that he wants to know what it is? */
export function canRead(at: Point, place: Circle): boolean {
  const { from, to, wide } = place.radius > LARGE ? SEES_LARGE : READS;
  return isInPicture(at, place, to, wide) && at.z + BEHIND - place.z > from;
}

/** The land is divided into squares that are so wide. */
const CELL = 0.5;
const SIDE = (HALF * 2) / CELL;
/** Not every step on a road needs a look of its own. */
const EVERY = 2;
/** Between the trunks at both sides of a look there is room for a crown, and at its end for what one looks at. */
const CROWN = 1.6;
const SIGN = 2.6;
const VISITOR = 1.6;

/** What a tree would hide: nothing, the visitor on a road, whom one sees through everything, or something he wants to read. */
export type Hides = 'nothing' | 'him' | 'words';
const HIDES: readonly Hides[] = ['nothing', 'him', 'words'];

/** Finds out what a tree would hide at every point of the land. He reads what stands at the `places`. */
export function findViews(places: readonly Circle[]): (x: number, z: number) => Hides {
  const views = new Uint8Array(SIDE * SIDE);
  const cellOf = (at: number) => Math.floor((at + HALF) / CELL);
  const inside = (cell: number) => Math.min(SIDE - 1, Math.max(0, cell));

  function clear(x: number, z: number, radius: number, what: number): void {
    for (let row = inside(cellOf(z - radius)); row <= inside(cellOf(z + radius)); row++)
      for (
        let column = inside(cellOf(x - radius));
        column <= inside(cellOf(x + radius));
        column++
      ) {
        const away = Math.hypot((column + 0.5) * CELL - HALF - x, (row + 0.5) * CELL - HALF - z);
        const cell = row * SIDE + column;
        if (away < radius) views[cell] = Math.max(views[cell] ?? 0, what);
      }
  }
  function look(eye: Point, { x, z, radius }: Circle, what: number): void {
    const far = Math.hypot(x - eye.x, z - eye.z);
    for (let way = 0; way < far; way++) {
      const part = way / far;
      clear(
        eye.x + (x - eye.x) * part,
        eye.z + (z - eye.z) * part,
        CROWN + (radius - CROWN) * part,
        what,
      );
    }
  }
  for (const { points } of Object.values(ROADS))
    for (const at of points.filter((_, i) => i % EVERY === 0)) {
      const eye = { x: at.x, z: at.z + BEHIND };
      look(eye, { x: at.x, z: at.z, radius: VISITOR }, 1);
      for (const place of places)
        if (canRead(at, place))
          look(eye, { ...place, radius: CROWN / 2 + Math.min(SIGN, place.radius) }, 2);
    }
  return (x, z) => HIDES[views[inside(cellOf(z)) * SIDE + inside(cellOf(x))] ?? 0] ?? 'nothing';
}
