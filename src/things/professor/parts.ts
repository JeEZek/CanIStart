import type { InstancedMesh, Mesh } from 'three/webgpu';
import { buildBlocks } from '../../shared/blocks.ts';
import { BLUE, DARK_GREY, FIR, GREY, INK, RED, SKIN, WHITE, YELLOW } from '../../shared/colours.ts';
import { repeat } from '../../shared/many.ts';

export const BROOM_LONG = 3;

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
