import type { Mesh } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { DARK_GREY, INK, RED, SKIN, STEEL, WHITE } from '../../shared/colours.ts';

/** The middle of the hatch in the roof, in the coordinates of the house. */
export const HATCH = { aside: 0.42, out: -0.92 };

export const SHOULDER = 0.62;

/** The man looks along Z and is about as high as the visitor. */
export const buildMan = (): Mesh =>
  buildBlocks([
    { size: [0.13, 0.32, 0.16], at: [-0.1, 0, 0], colour: STEEL },
    { size: [0.13, 0.32, 0.16], at: [0.1, 0, 0], colour: STEEL },
    { size: [0.38, 0.36, 0.25], at: [0, 0.3, 0], colour: RED },
    { size: [0.36, 0.3, 0.34], at: [0, 0.67, 0], colour: SKIN },
    { size: [0.4, 0.1, 0.38], at: [0, 0.94, -0.01], colour: DARK_GREY },
    { size: [0.05, 0.07, 0.02], at: [-0.08, 0.8, 0.17], colour: INK },
    { size: [0.05, 0.07, 0.02], at: [0.08, 0.8, 0.17], colour: INK },
    { size: [0.16, 0.05, 0.02], at: [0, 0.71, 0.17], colour: INK },
  ]);

/** Both arms, stretched up from the shoulders. */
export const buildArms = (): Mesh =>
  buildBlocks(
    [-1, 1].flatMap((side): readonly Block[] => [
      { size: [0.12, 0.34, 0.12], at: [side * 0.29, 0, 0], colour: RED, turn: [0, 0, side * -0.3] },
      { size: [0.13, 0.13, 0.13], at: [side * 0.36, 0.33, 0], colour: SKIN },
    ]),
  );

export const buildPaper = (): Mesh =>
  buildBlocks([{ size: [0.16, 0.03, 0.12], at: [0, 0, 0], colour: WHITE }]);
