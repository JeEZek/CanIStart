import { Group } from 'three/webgpu';
import { buildBlocks } from '../../shared/blocks.ts';
import { createPlate, nail } from '../../shared/board.ts';
import { DARK_GREY, LIGHT_GREY, ROCK } from '../../shared/colours.ts';
import type { Extra } from './contract.ts';
import { STONE_ANSWER, STONE_TITLE } from './texts.ts';

const BOARD = 0.65;
const STONE = { x: -1.75, z: 0.5 };

/** A small stone and an answer that is much longer than the question. */
export function createStone(): Extra {
  const view = new Group();
  const title = createPlate(2.9, 0.8, STONE_TITLE);
  title.position.set(BOARD, 1.78, 0.08);
  const answer = createPlate(2.9, 1.35, STONE_ANSWER);
  answer.position.set(BOARD, 0.705, 0.08);
  view.add(
    title,
    nail(
      answer,
      buildBlocks([
        { size: [3.02, 2.3, 0.1], at: [BOARD, -0.06, 0], colour: LIGHT_GREY },
        { size: [0.14, 2.5, 0.1], at: [BOARD - 1.1, -0.1, -0.09], colour: DARK_GREY },
        { size: [0.14, 2.5, 0.1], at: [BOARD + 1.1, -0.1, -0.09], colour: DARK_GREY },
        { size: [0.62, 0.32, 0.5], at: [STONE.x, -0.05, STONE.z], colour: ROCK, turn: [0, 0.3, 0] },
        {
          size: [0.44, 0.42, 0.34],
          at: [STONE.x, -0.05, STONE.z],
          colour: ROCK,
          turn: [0, 0.3, 0],
        },
      ]),
    ),
  );
  return {
    view,
    obstacles: [
      { x: STONE.x, z: STONE.z, radius: 0.3 },
      ...[-1.25, -0.75, -0.25, 0.25, 0.75, 1.25].map((x) => ({ x: BOARD + x, z: 0, radius: 0.27 })),
    ],
  };
}
