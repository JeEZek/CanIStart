import { Group } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { createPlate, nail } from '../../shared/board.ts';
import { DARK_GREY, LIGHT_GREY, ROCK } from '../../shared/colours.ts';
import type { Extra } from './contract.ts';
import { STONE_ANSWER, STONE_TITLE } from './texts.ts';

const BOARD = 0.65;
/** Two posts carry sticks with the question, and the answer hangs below them on a long sheet of paper. */
const TITLE = { wide: 2.9, high: 0.8, y: 2.35 };
const ANSWER = { wide: 2.7, high: 1.5, y: 1.13 };
const POSTS = { high: 2.95, aside: 1.05 };
const STONE = { x: -1.75, z: 0.5 };

/** A small stone and an answer that is much longer than the question. */
export function createStone(): Extra {
  const view = new Group();
  const title = createPlate(TITLE.wide, TITLE.high, STONE_TITLE);
  title.position.set(BOARD, TITLE.y, 0.08);
  const answer = createPlate(ANSWER.wide, ANSWER.high, STONE_ANSWER, LIGHT_GREY);
  answer.position.set(BOARD, ANSWER.y, 0.08);
  view.add(
    title,
    nail(
      answer,
      buildBlocks([
        ...[-POSTS.aside, POSTS.aside].map(
          (x): Block => ({
            size: [0.12, POSTS.high, 0.08],
            at: [BOARD + x, -0.2, 0],
            colour: DARK_GREY,
          }),
        ),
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
