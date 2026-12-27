import type { Mesh } from 'three/webgpu';
import { buildBlocks } from '../../shared/blocks.ts';
import { WHITE } from '../../shared/colours.ts';

/** One piece of glue: a thread along Z from its zero point, 1 long, 1 wide and 1 high. */
export function buildGlue(): Mesh {
  return buildBlocks([{ size: [1, 1, 1], at: [0, -0.5, 0.5], colour: WHITE }]);
}
