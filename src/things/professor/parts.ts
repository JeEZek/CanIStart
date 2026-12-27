import type { InstancedMesh } from 'three/webgpu';
import { buildBlocks } from '../../shared/blocks.ts';
import { FIR, RED, YELLOW } from '../../shared/colours.ts';
import { repeat } from '../../shared/many.ts';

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
