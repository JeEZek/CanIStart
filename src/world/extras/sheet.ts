import { Group } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { createPlate, nail } from '../../shared/board.ts';
import { DARK_GREY, FIR, LIGHT_GREY, WHITE, YELLOW } from '../../shared/colours.ts';
import type { Extra } from './contract.ts';
import { SHEET } from './texts.ts';

const SIGN = { x: -2.1, z: 0.6 };
const FOOT = { x: 0.75, z: 1.05 };
/** Where a fold hangs on the front, how wide and how high it is and how it leans. */
const FOLDS = [
  [-1.1, 0.34, 1.2, 0.12],
  [-0.62, 0.22, 1.5, 0.05],
  [-0.2, 0.36, 1.1, -0.04],
  [0.2, 0.2, 1.4, 0.06],
  [1.2, 0.34, 1.05, -0.14],
] as const;

/** The sheet hangs over something with a head and a back. It is wider at the ground. */
const cloth: readonly Block[] = [
  { size: [2.7, 0.7, 1.7], at: [0.1, 0.05, 0], colour: WHITE },
  { size: [2.4, 0.9, 1.5], at: [0.05, 0.5, 0], colour: WHITE, turn: [0, 0, -0.06] },
  { size: [1.9, 0.8, 1.3], at: [-0.1, 1.05, 0], colour: WHITE, turn: [0, 0, -0.22] },
  { size: [1.2, 0.9, 1.15], at: [-0.5, 1.45, 0.05], colour: WHITE, turn: [0, 0, 0.08] },
  { size: [0.85, 0.5, 0.85], at: [-0.52, 2.05, 0.05], colour: WHITE, turn: [0, 0, 0.08] },
  ...FOLDS.map(
    ([x, width, height, lean]): Block => ({
      size: [width, height, 0.22],
      at: [x, 0.02, 0.8],
      colour: WHITE,
      turn: [-0.1, 0, -lean],
    }),
  ),
];

/** The tail grows thinner and goes up at its end. */
const tail: readonly Block[] = [
  { size: [0.8, 0.55, 0.55], at: [1.6, -0.05, 0.3], colour: FIR },
  { size: [0.6, 0.42, 0.42], at: [2.15, 0, 0.3], colour: FIR, turn: [0, 0, 0.3] },
  { size: [0.55, 0.3, 0.32], at: [2.5, 0.25, 0.3], colour: FIR, turn: [0, 0, 0.9] },
  { size: [0.2, 0.5, 0.22], at: [2.65, 0.5, 0.3], colour: FIR },
  ...[
    [1.65, 0.45],
    [2.05, 0.4],
    [2.4, 0.52],
    [2.65, 0.94],
  ].map(
    ([x = 0, y = 0]): Block => ({
      size: [0.17, 0.17, 0.1],
      at: [x, y, 0.3],
      colour: YELLOW,
      turn: [0, 0, Math.PI / 4],
    }),
  ),
];

const foot: readonly Block[] = [
  { size: [0.75, 0.32, 0.7], at: [FOOT.x, -0.05, FOOT.z], colour: FIR },
  ...[-0.25, 0, 0.25].map(
    (x): Block => ({
      size: [0.12, 0.14, 0.16],
      at: [FOOT.x + x, 0, FOOT.z + 0.4],
      colour: WHITE,
    }),
  ),
];

/** Something huge that was not here before. The robot has nothing to do with it. */
export function createSheet(): Extra {
  const view = new Group();
  const plate = createPlate(1.5, 0.75, SHEET);
  plate.position.set(SIGN.x, 1.2, SIGN.z + 0.06);
  view.add(
    nail(
      plate,
      buildBlocks([
        ...cloth,
        ...tail,
        ...foot,
        { size: [1.6, 0.85, 0.06], at: [SIGN.x, 0.775, SIGN.z], colour: LIGHT_GREY },
        { size: [0.12, 0.95, 0.06], at: [SIGN.x, -0.1, SIGN.z], colour: DARK_GREY },
      ]),
    ),
  );
  return {
    view,
    obstacles: [
      { ...SIGN, radius: 0.2 },
      { x: -0.35, z: 0, radius: 0.95 },
      { x: 0.55, z: 0, radius: 0.95 },
      { x: FOOT.x, z: FOOT.z, radius: 0.45 },
      { x: 1.7, z: 0.3, radius: 0.35 },
      { x: 2.4, z: 0.3, radius: 0.35 },
    ],
  };
}
