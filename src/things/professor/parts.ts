import type { Mesh } from 'three/webgpu';
import { buildBlocks } from '../../shared/blocks.ts';
import { DARK_GREY, INK, WHITE, YELLOW } from '../../shared/colours.ts';
import { TURN } from './spots.ts';

export const PEDESTAL_HIGH = 0.5;
export const BROOM_LONG = 3;

/** What never moves. */
export const buildPedestal = (): Mesh =>
  buildBlocks([
    { size: [3.5, PEDESTAL_HIGH, 1.05], at: [0, 0, 0], colour: WHITE, turn: [0, TURN, 0] },
  ]);

/** It stands on its brush at the zero point. */
export const buildBroom = (): Mesh =>
  buildBlocks([
    { size: [0.1, BROOM_LONG, 0.1], at: [0, 0, 0], colour: DARK_GREY },
    { size: [0.75, 0.16, 0.2], at: [0, 0.3, 0], colour: INK },
    { size: [0.85, 0.34, 0.26], at: [0, 0, 0], colour: YELLOW },
  ]);
