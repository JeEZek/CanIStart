import type { Mesh } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { INK, LEAVES, ORANGE, SKIN, WHITE, YELLOW } from '../../shared/colours.ts';

const PAINT = 0.03;
const SHEET = 0.12;
/** So much brown cardboard is left around the painting. */
const RIM = 0.07;
const NECK = 2.1;
/** After the second bump the head hangs down. */
const BENT = 0.32;

/** Painted on the front, one layer over the other. */
function paint(
  width: number,
  height: number,
  x: number,
  y: number,
  colour: number,
  layer = 1,
  turn = 0,
): Block {
  const at = [x, y, (layer * PAINT) / 2] as const;
  return { size: [width, height, layer * PAINT], at, colour, turn: [0, 0, turn] };
}

const BODY = [
  paint(2.3, 0.8, 0, 0, ORANGE),
  paint(2, 0.8, 0, 0.75, ORANGE),
  paint(1.75, 0.6, 0, 1.5, ORANGE),
  paint(0.4, 1.2, 1, 1.65, ORANGE, 1, -0.12),
  paint(0.34, 0.32, 1.09, 2.8, SKIN),
  paint(0.14, 0.42, 1.09, 3.05, SKIN),
];
const HEAD = [
  paint(0.95, 0.85, 0, NECK, SKIN),
  paint(0.95, 0.22, 0, 2.85, INK, 2),
  paint(1.75, 0.16, 0, 3.05, INK, 2),
];
const MEDAL = [
  paint(0.1, 0.95, -0.36, 1.12, YELLOW, 2, 0.35),
  paint(0.1, 0.95, 0.36, 1.12, YELLOW, 2, -0.35),
  paint(0.46, 0.46, 0, 0.78, YELLOW, 3),
  paint(0.46, 0.46, 0, 0.78, YELLOW, 3, Math.PI / 4),
  paint(0.09, 0.28, 0, 0.87, INK, 4),
];
const FACE = [
  paint(0.85, 0.5, 0, 1.92, WHITE, 3),
  paint(0.5, 0.35, 0, 1.6, WHITE, 3),
  paint(0.3, 0.08, 0, 2.28, INK, 4),
  ...[-0.22, 0.22].flatMap((x) => [
    paint(0.26, 0.26, x, 2.5, WHITE, 2),
    paint(0.1, 0.12, x + 0.03, 2.56, INK, 3),
    paint(0.34, 0.08, x, 2.78, WHITE, 3),
  ]),
  paint(0.07, 0.42, -0.72, 2.68, YELLOW, 3),
];
const FIRST_CRACKS = [
  paint(0.06, 0.75, 0.5, 0, INK, 5, 0.35),
  paint(0.06, 0.6, 0.55, 0.6, INK, 5, -0.5),
  paint(0.06, 0.5, 0.95, 0.35, INK, 5, 1.2),
];
const MORE_CRACKS = [
  paint(0.08, 0.9, -0.55, 0.05, INK, 5, -0.4),
  paint(0.08, 0.7, -0.6, 0.8, INK, 5, 0.6),
  paint(0.08, 0.7, -0.85, 0.45, INK, 5, 1.3),
  paint(0.08, 1.2, 0.1, 1.45, INK, 5, 1.25),
];

/** The thick brown sheet behind the painting. */
const sheetOf = ({ size, at, turn }: Block): Block => ({
  size: [size[0] + RIM * 2, size[1] + RIM * 2, SHEET],
  at: [at[0], at[1] - (at[1] > 0 ? RIM : 0), -SHEET / 2],
  colour: LEAVES,
  turn,
});

/** Turns a block of the head around the neck. */
function bend({ size, at, colour, turn }: Block): Block {
  const up = at[1] + size[1] / 2 - NECK;
  const x = at[0] * Math.cos(BENT) - up * Math.sin(BENT);
  const y = at[0] * Math.sin(BENT) + up * Math.cos(BENT) + NECK - size[1] / 2;
  return { size, at: [x, y, at[2]], colour, turn: [0, 0, (turn?.[2] ?? 0) + BENT] };
}

/** The famous professor as he looks after 0, 1 and 2 bumps. Only one of them is shown. */
export function buildCardboards(): Mesh[] {
  const head = [...HEAD.map(sheetOf), ...HEAD, ...FACE];
  const body = [...BODY.map(sheetOf), ...BODY, ...MEDAL];
  return [
    [...body, ...head],
    [...body, ...head, ...FIRST_CRACKS],
    [...body, ...head.map(bend), ...FIRST_CRACKS, ...MORE_CRACKS],
  ].map(buildBlocks);
}
