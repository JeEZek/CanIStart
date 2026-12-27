import type { Mesh } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { BLUE, DARK_GREY, GREY, ORANGE, SAND, WHITE, YELLOW } from '../../shared/colours.ts';
import { PIVOT, POST } from './places.ts';

/** Two boxes, one turned by half a corner. From far away they look round. */
const round = (wide: number, high: number, y: number, colour: number): Block[] =>
  [0, Math.PI / 4].map((turn) => ({
    size: [wide, high, wide],
    at: [0, y, 0],
    colour,
    turn: [0, turn, 0],
  }));

/** Everything that never moves: the post of the bell. */
export const buildStill = (): Mesh =>
  buildBlocks([
    { size: [3.6, 0.03, 2.6], at: [0, 0, 0.3], colour: SAND },
    { size: [0.45, PIVOT.y + 0.2, 0.45], at: [POST.x, 0, POST.z], colour: GREY },
    { size: [0.4, 0.25, 1.7], at: [0, PIVOT.y, (POST.z + PIVOT.z) / 2], colour: GREY },
  ]);

/** So far the mouth of the bell is below the point where it hangs. */
export const MOUTH = 1.5;

export const buildBell = (): Mesh =>
  buildBlocks([
    ...round(0.35, 0.2, -0.15, DARK_GREY),
    ...round(0.85, 0.35, -0.4, YELLOW),
    ...round(1.2, 0.35, -0.75, YELLOW),
    ...round(1.28, 0.12, -0.87, DARK_GREY),
    ...round(1.5, 0.35, -1.15, YELLOW),
    ...round(1.85, 0.2, -1.33, YELLOW),
    ...round(2.2, 0.18, -MOUTH, YELLOW),
  ]);

const STRIPE = 0.21;
/** The leg of the sock is widest where it is stuck in the bell. */
const LEG = [0.75, 0.8, 1.15, 1.05, 0.9, 0.8, 0.75];

/** From the zero point of the sock down to its sole. */
export const SOCK_LONG = 1.6;

/** The upper end of the sock is a little above its zero point, its toes look to the right. */
export const buildSock = (): Mesh =>
  buildBlocks([
    ...LEG.flatMap((wide, i) => round(wide, STRIPE, (1 - i) * STRIPE, i % 2 ? WHITE : ORANGE)),
    { size: [0.84, 0.66, 0.84], at: [0.02, -SOCK_LONG, 0], colour: BLUE },
    { size: [0.25, 0.62, 0.8], at: [0.55, -SOCK_LONG, 0], colour: WHITE },
    { size: [0.25, 0.62, 0.8], at: [0.8, -SOCK_LONG, 0], colour: ORANGE },
    { size: [0.25, 0.62, 0.8], at: [1.05, -SOCK_LONG, 0], colour: WHITE },
    { size: [0.36, 0.58, 0.76], at: [1.34, 0.01 - SOCK_LONG, 0], colour: BLUE },
  ]);

/** One meter of the rope, around its middle. */
export const buildCord = (): Mesh =>
  buildBlocks([{ size: [0.13, 1, 0.13], at: [0, -0.5, 0], colour: ORANGE }]);

/** The thick end of the rope, for his hands. */
export const buildKnot = (): Mesh =>
  buildBlocks([
    { size: [0.36, 0.3, 0.36], at: [0, -0.1, 0], colour: ORANGE },
    { size: [0.24, 0.3, 0.24], at: [0, -0.38, 0], colour: ORANGE },
  ]);
