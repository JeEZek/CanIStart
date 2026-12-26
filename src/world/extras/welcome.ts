import { Group } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { createPlate } from '../../shared/board.ts';
import { BLUE, DARK_GREY, LIGHT_GREY, RED, YELLOW } from '../../shared/colours.ts';
import type { Extra } from './contract.ts';
import { WELCOME } from './texts.ts';

const POLE = 2.5;
/** The lower edge of the banner. Somebody who jumps does not hit it. */
const LOWER = 2.15;
const HEIGHT = 1.1;
const BALLOONS = [
  { right: -0.36, up: 0.2, colour: YELLOW },
  { right: 0, up: 0.5, colour: RED },
  { right: 0.36, up: 0.12, colour: BLUE },
];

/** Three balloons on strings at the top of one pole. */
const balloons = (pole: number): Block[] =>
  BALLOONS.flatMap(({ right, up, colour }): Block[] => {
    const x = pole + right;
    const y = LOWER + HEIGHT + up;
    return [
      { size: [0.32, 0.4, 0.32], at: [x, y, 0.12], colour },
      { size: [0.24, 0.5, 0.24], at: [x, y - 0.05, 0.12], colour },
      {
        size: [0.03, Math.hypot(right, up), 0.03],
        at: [pole + right / 2, y - up / 2 - Math.hypot(right, up) / 2, 0.1],
        colour: DARK_GREY,
        turn: [0, 0, -Math.atan2(right, up)],
      },
    ];
  });

/** A warm welcome in which nobody has filled in the name. The visitor runs through below it. */
export function createWelcome(): Extra {
  const view = new Group();
  const words = createPlate(POLE * 2 - 0.2, HEIGHT, WELCOME);
  words.position.set(0, LOWER + HEIGHT / 2, 0.05);
  view.add(
    words,
    buildBlocks([
      { size: [0.16, LOWER + HEIGHT + 0.25, 0.16], at: [-POLE, -0.1, 0], colour: DARK_GREY },
      { size: [0.16, LOWER + HEIGHT + 0.25, 0.16], at: [POLE, -0.1, 0], colour: DARK_GREY },
      { size: [POLE * 2, 0.07, 0.07], at: [0, LOWER - 0.05, 0.04], colour: LIGHT_GREY },
      { size: [POLE * 2, 0.07, 0.07], at: [0, LOWER + HEIGHT - 0.02, 0.04], colour: LIGHT_GREY },
      ...balloons(-POLE),
      ...balloons(POLE),
    ]),
  );
  return { view, obstacles: [-POLE, POLE].map((x) => ({ x, z: 0, radius: 0.18 })) };
}
