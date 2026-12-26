import { Group } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { createPlate, nail } from '../../shared/board.ts';
import { DARK_GREY, LEAVES, LIGHT_GREY, RED, SAND, TRAIL } from '../../shared/colours.ts';
import type { Extra } from './contract.ts';
import { BEACH } from './texts.ts';

const SURFACE = 0.05;
const SIGN = { x: 0.7, z: -1 };
const STEPS = 4;

/** The robot has walked across from the left to the right. Each foot has pressed the sand up around it. */
const footprints = Array.from({ length: STEPS }, (_, i): Block[] => {
  const x = -1.1 + i * 0.72;
  const z = i % 2 === 0 ? 0.72 : 0.12;
  return [
    { size: [0.68, 0.05, 0.5], at: [x, SURFACE - 0.02, z], colour: TRAIL },
    { size: [0.34, 0.05, 0.38], at: [x + 0.12, SURFACE, z], colour: LEAVES },
    { size: [0.16, 0.05, 0.34], at: [x - 0.18, SURFACE, z], colour: LEAVES },
  ];
}).flat();

/** A beach that is clean, apart from the footprints of the one who has cleaned it. */
export function createBeach(): Extra {
  const view = new Group();
  const plate = createPlate(1.5, 0.7, BEACH);
  plate.position.set(SIGN.x, 1.2, SIGN.z + 0.06);
  view.add(
    nail(
      plate,
      buildBlocks([
        { size: [3, 0.2, 2.4], at: [0, SURFACE - 0.2, 0], colour: SAND },
        ...footprints,
        { size: [1.6, 0.8, 0.06], at: [SIGN.x, 0.8, SIGN.z], colour: LIGHT_GREY },
        { size: [0.12, 0.95, 0.06], at: [SIGN.x, -0.1, SIGN.z], colour: DARK_GREY },
        // The tiny broom stands in the sand.
        { size: [0.05, 0.45, 0.05], at: [-0.95, 0.24, -0.6], colour: DARK_GREY },
        { size: [0.16, 0.05, 0.1], at: [-0.95, 0.21, -0.6], colour: RED },
        { size: [0.2, 0.17, 0.12], at: [-0.95, 0.04, -0.6], colour: LEAVES },
      ]),
    ),
  );
  return { view, obstacles: [{ ...SIGN, radius: 0.2 }] };
}
