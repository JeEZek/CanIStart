import { smooth } from '../../core/curves.ts';
import type { Point } from '../map.ts';
import { WORLDS } from './pictures/list.ts';

/** The arrow puts the first ones down one by one: right and left of ours, then the ones behind it. In seconds. */
const CLICKS: readonly (readonly [world: number, seconds: number])[] = [
  [0, 3.2],
  [1, 3.66],
  [4, 4.02],
  [5, 4.28],
  [3, 4.46],
  [2, 4.6],
];
/** Then it sweeps over whole rows, and every row is quicker than the one before. */
const SWEEPS = { from: 4.76, long: 0.27, quicker: 0.82, least: 0.075 };
/** Two worlds of a row are not farther apart than this. */
const SAME_ROW = 40;
/** The picture of a world stands at its front edge. Its middle is so far behind. */
const MIDDLE = 46;

/** On the clock of the worlds the 99 after these come from here on, so late that nobody ever waits for so long. */
export const SECOND = 500;

/** One world and when it is put down. */
interface Put extends Point {
  readonly world: number;
  readonly seconds: number;
}

const placeOf = (world: number) => {
  const [, x = 0, z = 0] = WORLDS[world] ?? [];
  return { world, x, z };
};

/** Row by row, from one side to the other and back. */
function sweep(): Put[] {
  const rows: ReturnType<typeof placeOf>[][] = [];
  for (let world = CLICKS.length; world < WORLDS.length; world++) {
    const place = placeOf(world);
    const row = rows.at(-1);
    if (row?.[0] && Math.abs(row[0].z - place.z) <= SAME_ROW) row.push(place);
    else rows.push([place]);
  }
  let from = SWEEPS.from;
  let long = SWEEPS.long;
  return rows.flatMap((row, i) => {
    const side = i % 2 ? -1 : 1;
    row.sort((one, other) => (one.x - other.x) * side);
    const puts = row.map((one, k) => ({ ...one, seconds: from + (long * k) / row.length }));
    from += long;
    long = Math.max(SWEEPS.least, long * SWEEPS.quicker);
    return puts;
  });
}

/** In the order in which they come. */
const puts: readonly Put[] = [
  ...CLICKS.map(([world, seconds]) => ({ ...placeOf(world), seconds })),
  ...sweep(),
];

/** When each of the 99 comes out of the floor, in the order of the list. In seconds since the camera has left him. */
export const startOf = (world: number): number =>
  puts.find((put) => put.world === world)?.seconds ?? 0;

/** When one after the other comes, in seconds since the camera has left him. */
export const timesOfCopies = (): readonly number[] => puts.map(({ seconds }) => seconds);

/** So many of them are there. */
export function countAt(seconds: number): number {
  const next = puts.findIndex((put) => put.seconds > seconds);
  return next === -1 ? puts.length : next;
}

export const COPIED_FROM = puts[0]?.seconds ?? 0;
export const COPIED_UNTIL = puts.at(-1)?.seconds ?? 0;

/** Seconds since the arrow has pressed for the last time. It only presses for the first ones. */
export function sinceClick(seconds: number): number {
  const last = CLICKS.findLast(([, at]) => at <= seconds);
  return last ? seconds - last[1] : -1;
}

/** Where the arrow is: at the place of the next world, a moment before it is there. */
export function arrowAt(seconds: number): Point {
  const next = countAt(seconds);
  const to = puts[next] ?? puts.at(-1) ?? { x: 0, z: 0, seconds: 0 };
  const from = puts[next - 1] ?? to;
  const part = from === to ? 1 : (seconds - from.seconds) / (to.seconds - from.seconds);
  // It stays for a moment where it has pressed, and then it is quickly at the next place.
  const gone = smooth(part * 1.25 - 0.15);
  return { x: from.x + (to.x - from.x) * gone, z: from.z + (to.z - from.z) * gone - MIDDLE };
}
