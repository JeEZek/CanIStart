import type { Mesh } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import {
  DARK_GREY,
  GREY,
  INK,
  LIGHT_GREY,
  ORANGE,
  PAPER,
  RED,
  SKIN,
  STEEL,
  WHITE,
  YELLOW,
} from '../../shared/colours.ts';
import { FULL, HALF, TABLE } from './logic.ts';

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

/** What should stand in a house stands on a bare floor: the table, three chairs and wet spots. */
export const buildRoom = (): Mesh =>
  buildBlocks([
    { size: [HALF * 2, 0.04, FULL], at: [0, 0, -FULL / 2], colour: LIGHT_GREY },
    { size: [1, 0.05, 1.3], at: [-0.75, 0, 0.7], colour: LIGHT_GREY },
    { size: [0.95, 0.09, 0.95], at: [TABLE.x, 0.52, -TABLE.deep], colour: WHITE },
    { size: [0.16, 0.52, 0.16], at: [TABLE.x, 0, -TABLE.deep], colour: DARK_GREY },
    ...[-0.25, 0, 0.25].map(
      (x, i): Block => ({
        size: [0.2, 0.1, 0.2],
        at: [x, 0.61, -TABLE.deep + (i - 1) * 0.24],
        colour: RED,
      }),
    ),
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

/** Everything that was missing: the back wall, windows on the side and the chimney. */
export function buildRest(): Mesh {
  const sideWindow = (z: number): Block[] => [
    { size: [0.08, 0.98, 0.98], at: [HALF + 0.02, 0.65, z], colour: WHITE },
    { size: [0.08, 0.8, 0.8], at: [HALF + 0.05, 0.74, z], colour: YELLOW },
    { size: [0.08, 0.8, 0.06], at: [HALF + 0.07, 0.74, z], colour: WHITE },
    { size: [0.24, 0.2, 1.1], at: [HALF + 0.14, 0.42, z], colour: DARK_GREY },
    { size: [0.18, 0.18, 0.2], at: [HALF + 0.14, 0.6, z - 0.3], colour: RED },
    { size: [0.18, 0.18, 0.2], at: [HALF + 0.14, 0.6, z + 0.3], colour: YELLOW },
  ];
  return buildBlocks([
    ...gable(-FULL, 0.12, PAPER),
    ...slopes(-FULL, 0.18, 0.4, WHITE),
    ...sideWindow(-1.2),
    ...sideWindow(-3),
    { size: [0.5, 1.5, 0.5], at: [CHIMNEY.x, CHIMNEY.y - 1.5, CHIMNEY.z], colour: WHITE },
    { size: [0.62, 0.14, 0.62], at: [CHIMNEY.x, CHIMNEY.y, CHIMNEY.z], colour: INK },
  ]);
}

/** The top of the chimney. */
export const CHIMNEY = { x: 0.8, y: 3.7, z: -2.9 };

/** Somebody who sits on a chair and looks along Z. The arm that is up holds an umbrella, later it cheers. */
export const buildPerson = (): Mesh =>
  buildBlocks([
    { size: [0.42, 0.3, 0.36], at: [0, 0, -0.04], colour: DARK_GREY },
    { size: [0.42, 0.8, 0.07], at: [0, 0, -0.24], colour: DARK_GREY },
    { size: [0.34, 0.4, 0.24], at: [0, 0.3, 0], colour: WHITE },
    { size: [0.3, 0.14, 0.3], at: [0, 0.3, 0.2], colour: STEEL },
    { size: [0.34, 0.28, 0.32], at: [0, 0.71, 0], colour: SKIN },
    { size: [0.4, 0.14, 0.38], at: [0, 0.93, -0.02], colour: INK },
    { size: [0.05, 0.07, 0.02], at: [-0.08, 0.81, 0.16], colour: INK },
    { size: [0.05, 0.07, 0.02], at: [0.08, 0.81, 0.16], colour: INK },
    { size: [0.12, 0.42, 0.13], at: [0.25, 0.55, 0.04], colour: WHITE },
    { size: [0.13, 0.12, 0.14], at: [0.25, 0.96, 0.04], colour: SKIN },
    { size: [0.12, 0.12, 0.34], at: [-0.23, 0.5, 0.14], colour: WHITE },
  ]);

/** An open umbrella. Its zero point is the hand. White, because everybody has another colour. */
export const buildUmbrella = (): Mesh =>
  buildBlocks([
    { size: [0.05, 0.75, 0.05], at: [0, -0.1, 0], colour: GREY },
    { size: [1.15, 0.07, 0.6], at: [0, 0.48, 0], colour: WHITE },
    { size: [0.6, 0.07, 1.15], at: [0, 0.48, 0], colour: WHITE },
    { size: [0.9, 0.07, 0.9], at: [0, 0.5, 0], colour: WHITE },
    { size: [0.6, 0.1, 0.6], at: [0, 0.57, 0], colour: WHITE },
  ]);
