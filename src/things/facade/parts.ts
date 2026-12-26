import type { Mesh } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import {
  DARK_GREY,
  GREY,
  LIGHT_GREY,
  ORANGE,
  PAPER,
  RED,
  STEEL,
  WHITE,
  YELLOW,
} from '../../shared/colours.ts';
import { FULL, HALF } from './logic.ts';

export const WALL = 1.9;
export const TOP = 3.2;
export const SLOPE = Math.atan2(TOP - WALL, HALF);
const SLOPE_LONG = Math.hypot(TOP - WALL, HALF) + 0.25;
const PLEATS = 10;
const PLEAT = FULL / PLEATS;
/** So deep the folds go in and out. */
const ZIGZAG = 0.16;
const GABLE_ROWS = 6;

/** The two slopes of a roof around the depth `z`, `thick` high and `long` deep. */
const slopes = (z: number, thick: number, long: number, colour: number, tilt = 0): Block[] =>
  [-1, 1].map((side) => ({
    size: [SLOPE_LONG, thick, long],
    at: [
      side * (Math.cos(SLOPE) * SLOPE_LONG) * 0.5,
      TOP + 0.03 - (Math.sin(SLOPE) * SLOPE_LONG) / 2 - thick / 2,
      z,
    ],
    colour,
    turn: [tilt, 0, -side * SLOPE],
  }));

/** A wall with a pointed top. The roof hides that the point is made of steps. */
function gable(z: number, thick: number, colour: number): Block[] {
  const row = (TOP - WALL) / GABLE_ROWS;
  const rows = Array.from({ length: GABLE_ROWS }, (_, i): Block => {
    const wide = HALF * 2 * (1 - (i + 0.5) / GABLE_ROWS);
    return { size: [wide, row, thick], at: [0, WALL + i * row, z], colour };
  });
  return [{ size: [HALF * 2, WALL, thick], at: [0, 0, z], colour }, ...rows];
}

/** A window that looks along Z. */
const window = (x: number, y: number, z: number, wide: number, high: number): Block[] => [
  { size: [wide + 0.18, high + 0.18, 0.06], at: [x, y - 0.09, z], colour: WHITE },
  { size: [wide, high, 0.06], at: [x, y, z + 0.03], colour: STEEL },
  { size: [0.06, high, 0.06], at: [x, y, z + 0.05], colour: WHITE },
  { size: [wide, 0.06, 0.06], at: [x, y + high / 2, z + 0.05], colour: WHITE },
];

const flowers = (x: number, y: number, z: number): Block[] => [
  { size: [1.2, 0.2, 0.22], at: [x, y, z], colour: DARK_GREY },
  ...[-0.42, -0.14, 0.14, 0.42].map(
    (side, i): Block => ({
      size: [0.18, 0.18, 0.18],
      at: [x + side, y + 0.18, z],
      colour: i % 2 ? YELLOW : RED,
    }),
  ),
];

/** The proud front. Its back is bare board. */
export const buildFront = (): Mesh =>
  buildBlocks([
    ...gable(0, 0.1, PAPER),
    ...gable(-0.08, 0.06, GREY),
    ...slopes(0.08, 0.16, 0.36, STEEL),
    { size: [0.18, WALL, 0.1], at: [-HALF + 0.09, 0, 0.08], colour: WHITE },
    { size: [0.18, WALL, 0.1], at: [HALF - 0.09, 0, 0.08], colour: WHITE },
    { size: [0.98, 1.5, 0.06], at: [-0.75, 0, 0.07], colour: WHITE },
    { size: [0.8, 1.4, 0.08], at: [-0.75, 0, 0.09], colour: RED },
    { size: [0.1, 0.1, 0.08], at: [-0.47, 0.65, 0.15], colour: YELLOW },
    { size: [1.2, 0.12, 0.3], at: [-0.75, 1.5, 0.16], colour: STEEL },
    ...window(0.75, 0.8, 0.07, 0.8, 0.75),
    ...flowers(0.75, 0.5, 0.2),
    ...window(0, 2.1, 0.07, 0.45, 0.45),
  ]);

/** The bare floor behind the front, and a step before the door. */
export const buildRoom = (): Mesh =>
  buildBlocks([
    { size: [HALF * 2, 0.04, FULL], at: [0, 0, -FULL / 2], colour: LIGHT_GREY },
    { size: [1, 0.05, 1.3], at: [-0.75, 0, 0.7], colour: LIGHT_GREY },
  ]);

/** Both side walls and the roof at their full length, folded like an accordion. */
export function buildFolds(): Mesh {
  const tilt = Math.atan2(ZIGZAG, PLEAT);
  const long = Math.hypot(ZIGZAG, PLEAT);
  return buildBlocks(
    Array.from({ length: PLEATS }, (_, i): Block[] => {
      const z = -(i + 0.5) * PLEAT;
      const way = i % 2 ? 1 : -1;
      const walls = [-1, 1].map(
        (side): Block => ({
          size: [0.06, WALL - 0.14, long],
          at: [side * (HALF - ZIGZAG / 2), 0, z],
          colour: i % 2 ? PAPER : LIGHT_GREY,
          turn: [0, way * side * tilt, 0],
        }),
      );
      return [...walls, ...slopes(z, 0.07, long, i % 2 ? STEEL : DARK_GREY, way * tilt)];
    }).flat(),
  );
}

/** The orange edge that wants to be pulled, with a handle on both sides. */
export const buildEdge = (): Mesh =>
  buildBlocks([
    ...slopes(0, 0.24, 0.22, ORANGE),
    ...[-1, 1].flatMap((side): Block[] => [
      { size: [0.3, WALL, 0.22], at: [side * (HALF - 0.05), 0, 0], colour: ORANGE },
      { size: [0.14, 0.12, 0.3], at: [side * (HALF - 0.05), 0.5, -0.2], colour: ORANGE },
      { size: [0.14, 0.12, 0.3], at: [side * (HALF - 0.05), 1.1, -0.2], colour: ORANGE },
      { size: [0.16, 0.72, 0.14], at: [side * (HALF - 0.05), 0.5, -0.38], colour: ORANGE },
    ]),
  ]);

/** The wall that was missing at the back. */
export const buildRest = (): Mesh =>
  buildBlocks([...gable(-FULL, 0.12, PAPER), ...slopes(-FULL, 0.18, 0.4, WHITE)]);
