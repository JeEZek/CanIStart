import type { Mesh } from 'three/webgpu';
import { buildBlocks } from '../../shared/blocks.ts';
import { WHITE } from '../../shared/colours.ts';
import { TURN } from './spots.ts';

export const PEDESTAL_HIGH = 0.5;

/** What never moves. */
export const buildPedestal = (): Mesh =>
  buildBlocks([
    { size: [3.5, PEDESTAL_HIGH, 1.05], at: [0, 0, 0], colour: WHITE, turn: [0, TURN, 0] },
  ]);
