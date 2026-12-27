import { Group } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { createPlate, nail } from '../../shared/board.ts';
import { DARK_GREY, GREY, INK, LIGHT_GREY, WHITE } from '../../shared/colours.ts';
import type { Extra } from './contract.ts';
import { MONUMENT } from './texts.ts';

/** The top of the pedestal. */
const TOP = 1.3;

/** A gentleman of stone, about 1.7 high. One hand explains, the other one rests on his hip. */
const sir: readonly Block[] = [
  { size: [0.17, 0.55, 0.2], at: [-0.14, TOP, 0], colour: DARK_GREY },
  { size: [0.17, 0.55, 0.2], at: [0.14, TOP, 0], colour: DARK_GREY },
  { size: [0.2, 0.1, 0.32], at: [-0.14, TOP, 0.06], colour: INK },
  { size: [0.2, 0.1, 0.32], at: [0.14, TOP, 0.06], colour: INK },
  // The tails of his coat.
  { size: [0.6, 0.75, 0.1], at: [0, TOP + 0.2, -0.15], colour: DARK_GREY },
  { size: [0.52, 0.55, 0.34], at: [0, TOP + 0.5, 0], colour: DARK_GREY },
  { size: [0.14, 0.2, 0.04], at: [0, TOP + 0.83, 0.18], colour: WHITE },
  { size: [0.36, 0.38, 0.34], at: [0, TOP + 1.1, 0], colour: GREY },
  { size: [0.4, 0.12, 0.38], at: [0, TOP + 1.42, -0.02], colour: WHITE },
  { size: [0.12, 0.26, 0.26], at: [-0.22, TOP + 1.14, -0.04], colour: WHITE },
  { size: [0.12, 0.26, 0.26], at: [0.22, TOP + 1.14, -0.04], colour: WHITE },
  { size: [0.05, 0.06, 0.02], at: [-0.08, TOP + 1.31, 0.17], colour: INK },
  { size: [0.05, 0.06, 0.02], at: [0.08, TOP + 1.31, 0.17], colour: INK },
  // His moustache.
  { size: [0.17, 0.06, 0.04], at: [-0.07, TOP + 1.19, 0.18], colour: INK, turn: [0, 0, 0.4] },
  { size: [0.17, 0.06, 0.04], at: [0.07, TOP + 1.19, 0.18], colour: INK, turn: [0, 0, -0.4] },
  // The arm that explains, with its finger.
  { size: [0.36, 0.14, 0.16], at: [-0.4, TOP + 0.86, 0], colour: DARK_GREY },
  { size: [0.14, 0.5, 0.16], at: [-0.52, TOP + 0.9, 0], colour: DARK_GREY },
  { size: [0.18, 0.16, 0.18], at: [-0.52, TOP + 1.4, 0], colour: GREY },
  { size: [0.07, 0.28, 0.07], at: [-0.55, TOP + 1.54, 0], colour: GREY },
  // The arm on his hip.
  { size: [0.13, 0.42, 0.16], at: [0.38, TOP + 0.64, 0], colour: DARK_GREY, turn: [0, 0, 0.7] },
  { size: [0.13, 0.36, 0.16], at: [0.38, TOP + 0.44, 0], colour: DARK_GREY, turn: [0, 0, -0.8] },
];

/** Somebody who never lived, with dates that cannot be true, on the stone he invented. */
export function createMonument(): Extra {
  const view = new Group();
  const plate = createPlate(2.3, 0.95, MONUMENT);
  plate.position.set(0, 0.7, 0.62);
  view.add(
    nail(
      plate,
      buildBlocks([
        { size: [2.8, 0.25, 1.4], at: [0, -0.1, 0], colour: GREY },
        { size: [2.5, 1.1, 1.15], at: [0, 0.1, 0], colour: LIGHT_GREY },
        { size: [2.7, 0.12, 1.3], at: [0, TOP - 0.12, 0], colour: GREY },
        ...sir,
      ]),
    ),
  );
  return { view, obstacles: [-0.75, 0, 0.75].map((x) => ({ x, z: 0, radius: 0.72 })) };
}
