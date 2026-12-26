import type { Mesh } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { INK, RED, SKIN, WHITE, YELLOW } from '../../shared/colours.ts';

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
