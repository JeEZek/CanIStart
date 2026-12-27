import { Group } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { createPlate, nail } from '../../shared/board.ts';
import {
  BLUE,
  DARK_GREY,
  GREY,
  LEAVES,
  LIGHT_GREY,
  RED,
  WHITE,
  YELLOW,
} from '../../shared/colours.ts';
import type { Extra } from './contract.ts';
import { BROOM } from './texts.ts';

const CAKE = { x: -1.45, z: 0.4 };
const LAMP = { x: -0.45, lean: -0.34 };
/** The hill goes up to this side, so the plate stands high. */
const PLATE = { x: 1.42, y: 1.42, z: 0.14 };
const HANDLE = { x: 1.3, lean: 0.55 };

/** A box on a pole that starts at `x` on the ground and leans: `along` is the way up to the middle of the box. */
function onPole(
  { x, lean }: { readonly x: number; readonly lean: number },
  along: number,
  size: Block['size'],
  colour: number,
  z = 0,
): Block {
  const y = along * Math.cos(lean) - size[1] / 2;
  return { size, at: [x - along * Math.sin(lean), y, z], colour, turn: [0, 0, lean] };
}

/** Two squares on top of each other are round enough for a cake. */
const layer = (size: number, height: number, y: number, colour: number): Block[] =>
  [0, Math.PI / 4].map((turn) => ({
    size: [size, height, size],
    at: [CAKE.x, y, CAKE.z],
    colour,
    turn: [0, turn, 0],
  }));

const cake: readonly Block[] = [
  { size: [0.3, 0.5, 0.3], at: [CAKE.x, -0.1, CAKE.z], colour: DARK_GREY },
  ...layer(0.8, 0.06, 0.4, LIGHT_GREY),
  ...layer(0.6, 0.2, 0.46, LEAVES),
  ...layer(0.64, 0.12, 0.66, WHITE),
  { size: [0.08, 0.3, 0.08], at: [CAKE.x, 0.78, CAKE.z], colour: BLUE },
  { size: [0.09, 0.14, 0.09], at: [CAKE.x, 1.1, CAKE.z], colour: YELLOW },
];

/** A lamp that falls over and a broom that holds it. It was only for a few days, today is its birthday. */
export function createBroom(): Extra {
  const view = new Group();
  const plate = createPlate(1.3, 0.62, BROOM);
  plate.position.set(PLATE.x, PLATE.y, PLATE.z + 0.06);
  view.add(
    nail(
      plate,
      buildBlocks([
        { size: [0.5, 0.25, 0.5], at: [LAMP.x, -0.05, 0], colour: GREY },
        onPole(LAMP, 1.2, [0.13, 2.5, 0.13], DARK_GREY),
        onPole(LAMP, 2.48, [0.3, 0.08, 0.3], DARK_GREY),
        onPole(LAMP, 2.74, [0.38, 0.46, 0.38], YELLOW),
        onPole(LAMP, 3.01, [0.54, 0.1, 0.54], DARK_GREY),
        onPole(LAMP, 3.1, [0.26, 0.1, 0.26], DARK_GREY),
        onPole(HANDLE, 0.85, [0.08, 1.7, 0.08], DARK_GREY),
        onPole(HANDLE, 1.62, [0.62, 0.12, 0.2], RED),
        onPole(HANDLE, 1.82, [0.58, 0.3, 0.16], LEAVES),
        { size: [0.1, PLATE.y + 0.25, 0.06], at: [PLATE.x, 0, PLATE.z], colour: DARK_GREY },
        ...cake,
      ]),
    ),
  );
  return {
    view,
    obstacles: [
      { ...CAKE, radius: 0.4 },
      { x: LAMP.x, z: 0, radius: 0.3 },
      { x: 0.3, z: 0, radius: 0.3 },
      { x: 0.85, z: 0.1, radius: 0.3 },
      { x: 1.55, z: 0.1, radius: 0.3 },
    ],
  };
}
