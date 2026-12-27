import { Group } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { createPlate } from '../../shared/board.ts';
import { DARK_GREY, GREY, INK, LIGHT_GREY, RED, WHITE, YELLOW } from '../../shared/colours.ts';
import type { Extra } from './contract.ts';
import { SHOP, SHOP_SEAL } from './texts.ts';

const STRIPES = 7;
const SEAL = { x: 2.6, y: 1.2, z: 1.2 };

/** The roof of cloth above the window, in stripes. */
const awning = Array.from(
  { length: STRIPES },
  (_, i): Block => ({
    size: [0.3, 0.06, 0.6],
    at: [-0.05 + i * 0.3, 1.5, 0.8],
    colour: i % 2 === 0 ? DARK_GREY : WHITE,
    turn: [0.5, 0, 0],
  }),
);

/** Equal squares, each turned a little further, look like a round thing with teeth. */
const disc = (size: number, z: number, colour: number): Block[] =>
  [0, 1, 2, 3].map((i) => ({
    size: [size, size, 0.05],
    at: [SEAL.x, SEAL.y - size / 2, z],
    colour,
    turn: [0, 0, (i * Math.PI) / 8],
  }));

/** A cafe that cannot spell its own name. The seal beside it is proud of that. */
export function createShop(): Extra {
  const view = new Group();
  const name = createPlate(4.2, 0.9, SHOP);
  name.position.set(0, 2.5, 0.68);
  const seal = createPlate(0.92, 0.72, SHOP_SEAL, WHITE);
  seal.position.set(SEAL.x, SEAL.y, SEAL.z + 0.07);
  view.add(
    name,
    seal,
    buildBlocks([
      { size: [4.2, 2, 1.1], at: [0, 0, 0], colour: GREY },
      { size: [4.4, 1.1, 1.2], at: [0, 1.95, 0.05], colour: LIGHT_GREY },
      { size: [4.6, 0.12, 1.4], at: [0, 3.05, 0.05], colour: DARK_GREY },
      { size: [0.95, 1.6, 0.06], at: [-1.2, 0, 0.55], colour: WHITE },
      { size: [0.75, 1.48, 0.06], at: [-1.2, 0, 0.59], colour: DARK_GREY },
      { size: [0.08, 0.08, 0.08], at: [-0.93, 0.7, 0.64], colour: YELLOW },
      { size: [2, 0.95, 0.06], at: [0.85, 0.6, 0.55], colour: WHITE },
      { size: [1.84, 0.8, 0.06], at: [0.85, 0.68, 0.57], colour: INK },
      { size: [2.1, 0.08, 0.3], at: [0.85, 0.54, 0.68], colour: WHITE },
      // A cup on the window sill.
      { size: [0.2, 0.18, 0.18], at: [0.4, 0.62, 0.72], colour: WHITE },
      { size: [0.1, 0.1, 0.04], at: [0.54, 0.66, 0.72], colour: WHITE },
      ...awning,
      { size: [0.1, 1.2, 0.06], at: [SEAL.x, -0.1, SEAL.z - 0.05], colour: DARK_GREY },
      ...[-1, 1].map(
        (side): Block => ({
          size: [0.24, 0.6, 0.04],
          at: [SEAL.x + side * 0.2, 0.12, SEAL.z - 0.02],
          colour: RED,
          turn: [0, 0, side * 0.3],
        }),
      ),
      ...disc(1.2, SEAL.z, YELLOW),
      ...disc(1, SEAL.z + 0.02, WHITE),
    ]),
  );
  return {
    view,
    obstacles: [
      ...[-1.55, -0.5, 0.5, 1.55].map((x) => ({ x, z: 0, radius: 0.7 })),
      { x: SEAL.x, z: SEAL.z, radius: 0.3 },
    ],
  };
}
