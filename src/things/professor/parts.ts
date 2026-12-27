import type { InstancedMesh } from 'three/webgpu';
import { buildBlocks } from '../../shared/blocks.ts';
import { DARK_GREY, FIR, GREY, INK, RED, SKIN, YELLOW } from '../../shared/colours.ts';
import { repeat } from '../../shared/many.ts';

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
