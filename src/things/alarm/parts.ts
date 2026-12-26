import type { Mesh } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import {
  BLUE,
  DARK_GREY,
  GREY,
  INK,
  LIGHT_GREY,
  ORANGE,
  RED,
  SAND,
  SKIN,
  STEEL,
  WHITE,
  YELLOW,
} from '../../shared/colours.ts';
import { BED_HEIGHT, BEDS, HOUSE, PIVOT, POST } from './places.ts';

/** Two boxes, one turned by half a corner. From far away they look round. */
const round = (wide: number, high: number, y: number, colour: number): Block[] =>
  [0, Math.PI / 4].map((turn) => ({
    size: [wide, high, wide],
    at: [0, y, 0],
    colour,
    turn: [0, turn, 0],
  }));

const bed = ({ x, z, side }: (typeof BEDS)[number]): Block[] => [
  { size: [2.2, 0.3, 1.2], at: [x, 0, z], colour: DARK_GREY },
  { size: [2.1, 0.2, 1.1], at: [x, 0.3, z], colour: WHITE },
  { size: [0.14, 1.05, 1.2], at: [x + side * 1.12, 0, z], colour: DARK_GREY },
  { size: [0.45, 0.14, 0.8], at: [x + side * 0.8, BED_HEIGHT, z], colour: LIGHT_GREY },
];

const house = ({ x, z }: typeof HOUSE): Block[] => [
  { size: [2.6, 1.7, 1.9], at: [x, 0, z], colour: LIGHT_GREY },
  { size: [3, 0.35, 2.2], at: [x, 1.7, z], colour: STEEL },
  { size: [2.1, 0.35, 1.8], at: [x, 2.05, z], colour: STEEL },
  { size: [1.2, 0.35, 1.4], at: [x, 2.4, z], colour: STEEL },
  { size: [0.6, 1.1, 0.1], at: [x - 0.65, 0, z + 0.95], colour: DARK_GREY },
  { size: [0.8, 0.7, 0.1], at: [x + 0.5, 0.7, z + 0.95], colour: INK },
];

/** Everything that never moves: the post of the bell, two beds and the house. */
export const buildStill = (): Mesh =>
  buildBlocks([
    { size: [3.6, 0.03, 2.6], at: [0, 0, 0.3], colour: SAND },
    { size: [0.45, PIVOT.y + 0.2, 0.45], at: [POST.x, 0, POST.z], colour: GREY },
    { size: [0.4, 0.25, 1.7], at: [0, PIVOT.y, (POST.z + PIVOT.z) / 2], colour: GREY },
    ...BEDS.flatMap(bed),
    ...house(HOUSE),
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

/** The thick end of the rope, for his hands. */
export const buildKnot = (): Mesh =>
  buildBlocks([
    { size: [0.36, 0.3, 0.36], at: [0, -0.1, 0], colour: ORANGE },
    { size: [0.24, 0.3, 0.24], at: [0, -0.38, 0], colour: ORANGE },
  ]);

/** A fireman who stands and looks along Z. */
export const buildFireman = (): Mesh =>
  buildBlocks([
    { size: [0.17, 0.35, 0.2], at: [-0.12, 0, 0], colour: INK },
    { size: [0.17, 0.35, 0.2], at: [0.12, 0, 0], colour: INK },
    { size: [0.46, 0.42, 0.28], at: [0, 0.35, 0], colour: INK },
    { size: [0.48, 0.09, 0.3], at: [0, 0.48, 0], colour: YELLOW },
    { size: [0.13, 0.42, 0.18], at: [-0.31, 0.34, 0.02], colour: INK },
    { size: [0.13, 0.42, 0.18], at: [0.31, 0.34, 0.02], colour: INK },
    { size: [0.4, 0.34, 0.36], at: [0, 0.78, 0], colour: SKIN },
    { size: [0.22, 0.05, 0.02], at: [0, 0.86, 0.19], colour: INK },
    { size: [0.56, 0.08, 0.6], at: [0, 1.04, 0.04], colour: RED },
    { size: [0.42, 0.18, 0.42], at: [0, 1.1, 0], colour: RED },
  ]);

const PAWS = [-0.13, 0.13].flatMap((x) => [-0.24, 0.24].map((z) => ({ x, z })));

/** A dog that looks along Z. */
export const buildDog = (): Mesh =>
  buildBlocks([
    { size: [0.4, 0.36, 0.78], at: [0, 0.26, 0], colour: WHITE },
    { size: [0.42, 0.2, 0.28], at: [0, 0.44, -0.12], colour: INK },
    { size: [0.4, 0.38, 0.36], at: [0, 0.54, 0.46], colour: WHITE },
    { size: [0.24, 0.18, 0.2], at: [0, 0.56, 0.7], colour: WHITE },
    { size: [0.12, 0.09, 0.06], at: [0, 0.68, 0.8], colour: INK },
    { size: [0.09, 0.32, 0.2], at: [-0.24, 0.56, 0.42], colour: INK },
    { size: [0.09, 0.32, 0.2], at: [0.24, 0.56, 0.42], colour: INK },
    { size: [0.09, 0.36, 0.09], at: [0, 0.56, -0.4], colour: INK },
    ...PAWS.map(({ x, z }): Block => ({ size: [0.12, 0.28, 0.12], at: [x, 0, z], colour: WHITE })),
  ]);
