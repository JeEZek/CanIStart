import type { Mesh } from 'three/webgpu';
import { buildBlocks } from '../../shared/blocks.ts';
import { DARK_GREY, INK, SKIN, WHITE } from '../../shared/colours.ts';

/** A guest with his arms stretched out along Z. He stands on his zero point. */
export const buildGuest = (): Mesh =>
  buildBlocks([
    { size: [0.14, 0.34, 0.16], at: [-0.11, 0, 0], colour: DARK_GREY },
    { size: [0.14, 0.34, 0.16], at: [0.11, 0, 0], colour: DARK_GREY },
    { size: [0.42, 0.42, 0.26], at: [0, 0.32, 0], colour: WHITE },
    { size: [0.1, 0.1, 0.5], at: [-0.25, 0.58, 0.22], colour: WHITE },
    { size: [0.1, 0.1, 0.5], at: [0.25, 0.58, 0.22], colour: WHITE },
    { size: [0.12, 0.12, 0.12], at: [-0.25, 0.57, 0.5], colour: SKIN },
    { size: [0.12, 0.12, 0.12], at: [0.25, 0.57, 0.5], colour: SKIN },
    { size: [0.36, 0.32, 0.34], at: [0, 0.76, 0], colour: SKIN },
    { size: [0.4, 0.12, 0.38], at: [0, 1.04, -0.02], colour: DARK_GREY },
    { size: [0.06, 0.08, 0.02], at: [-0.09, 0.9, 0.17], colour: INK },
    { size: [0.06, 0.08, 0.02], at: [0.09, 0.9, 0.17], colour: INK },
  ]);

/** One piece of glue: a thread along Z from its zero point, 1 long, 1 wide and 1 high. */
export function buildGlue(): Mesh {
  return buildBlocks([{ size: [1, 1, 1], at: [0, -0.5, 0.5], colour: WHITE }]);
}
