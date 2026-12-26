import {
  BackSide,
  CylinderGeometry,
  type InstancedMesh,
  Mesh,
  MeshBasicMaterial,
} from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import {
  BLUE,
  DARK_GREY,
  FIR,
  GREY,
  INK,
  LIGHT_GREY,
  RED,
  SKIN,
  STEEL,
  WHITE,
  YELLOW,
} from '../../shared/colours.ts';
import { repeat } from '../../shared/many.ts';
import { BOOKS, TURN } from './spots.ts';

export const PEDESTAL_HIGH = 0.5;
export const BOOK = 0.2;
export const BROOM_LONG = 3;
const PILE = [BLUE, LIGHT_GREY, STEEL, DARK_GREY, RED];
export const PILE_HIGH = PILE.length * BOOK;

/** What never moves: the pedestal and the books of the real professor. */
export const buildPedestal = (): Mesh =>
  buildBlocks([
    { size: [3.5, PEDESTAL_HIGH, 1.05], at: [0, 0, 0], colour: WHITE, turn: [0, TURN, 0] },
    ...PILE.flatMap((colour, i): Block[] => {
      const turn = [0, (i % 2 ? -0.16 : 0.12) * (i + 1) * 0.5, 0] as const;
      const at = [BOOKS.x, i * BOOK, BOOKS.z] as const;
      return [
        { size: [1.05, BOOK, 0.75], at, colour, turn },
        { size: [0.95, BOOK * 0.6, 0.8], at: [at[0], at[1] + 0.04, at[2]], colour: WHITE, turn },
      ];
    }),
  ]);

/** It stands on its brush at the zero point. */
export const buildBroom = (): Mesh =>
  buildBlocks([
    { size: [0.1, BROOM_LONG, 0.1], at: [0, 0, 0], colour: DARK_GREY },
    { size: [0.75, 0.16, 0.2], at: [0, 0.3, 0], colour: INK },
    { size: [0.85, 0.34, 0.26], at: [0, 0, 0], colour: YELLOW },
  ]);

/** Small, but round and real. He looks along Z. */
export const buildRealProfessor = (): Mesh =>
  buildBlocks([
    { size: [0.4, 0.45, 0.28], at: [0, 0, 0], colour: BLUE },
    { size: [0.36, 0.32, 0.34], at: [0, 0.45, 0], colour: SKIN },
    { size: [0.36, 0.26, 0.12], at: [0, 0.34, 0.17], colour: WHITE },
    { size: [0.4, 0.14, 0.2], at: [0, 0.58, -0.1], colour: WHITE },
    { size: [0.06, 0.08, 0.02], at: [-0.09, 0.63, 0.18], colour: INK },
    { size: [0.06, 0.08, 0.02], at: [0.09, 0.63, 0.18], colour: INK },
    { size: [0.38, 0.1, 0.36], at: [0, 0.76, 0], colour: INK },
    { size: [0.62, 0.05, 0.62], at: [0, 0.86, 0], colour: INK },
    { size: [0.11, 0.5, 0.12], at: [-0.27, 0.35, 0], colour: BLUE, turn: [0, 0, 0.35] },
    { size: [0.11, 0.5, 0.12], at: [0.27, 0.35, 0], colour: BLUE, turn: [0, 0, -0.35] },
    { size: [0.06, 0.75, 0.06], at: [-0.38, 0.6, 0], colour: DARK_GREY },
    { size: [0.06, 0.75, 0.06], at: [0.38, 0.6, 0], colour: DARK_GREY },
  ]);

/** The people who admire him. They look along Z and hold their hands before them. */
export const buildFans = (count: number): InstancedMesh =>
  repeat(
    buildBlocks([
      { size: [0.3, 0.32, 0.2], at: [0, 0, 0], colour: DARK_GREY },
      { size: [0.38, 0.36, 0.26], at: [0, 0.3, 0], colour: GREY },
      { size: [0.34, 0.3, 0.32], at: [0, 0.68, 0], colour: SKIN },
      { size: [0.38, 0.14, 0.38], at: [0, 0.88, -0.02], colour: INK },
      { size: [0.1, 0.1, 0.3], at: [-0.2, 0.46, 0.18], colour: SKIN },
      { size: [0.1, 0.1, 0.3], at: [0.2, 0.46, 0.18], colour: SKIN },
    ]),
    count,
  );

export const buildFlowers = (count: number): InstancedMesh =>
  repeat(
    buildBlocks([
      { size: [0.06, 0.34, 0.06], at: [0, 0, 0], colour: FIR },
      { size: [0.3, 0.12, 0.12], at: [0, 0.36, 0], colour: RED },
      { size: [0.12, 0.3, 0.12], at: [0, 0.27, 0], colour: RED },
      { size: [0.12, 0.12, 0.16], at: [0, 0.36, 0], colour: YELLOW },
    ]),
    count,
  );

/**
 * The light that falls on somebody who deserves it. It stands on its zero point.
 * Only its far side is drawn, so it does not make him pale.
 */
export function buildLight(): Mesh {
  const high = 6;
  const shape = new CylinderGeometry(0.2, 1.15, high, 24, 1, true).translate(0, high / 2, 0);
  const material = new MeshBasicMaterial({
    color: YELLOW,
    transparent: true,
    opacity: 0.45,
    side: BackSide,
    depthWrite: false,
  });
  return new Mesh(shape, material);
}
