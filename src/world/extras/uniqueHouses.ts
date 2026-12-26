import { Group, type InstancedMesh, Matrix4 } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { createPlate } from '../../shared/board.ts';
import { DARK_GREY, STEEL, WHITE, YELLOW } from '../../shared/colours.ts';
import { repeat } from '../../shared/many.ts';
import type { Extra } from './contract.ts';
import { UNIQUE } from './texts.ts';

const PLACES = [-2.4, 0, 2.4];
const PLATE = { y: 0.55, z: 1.15 };
const SLOPE = Math.PI / 4;

/** One half of the roof. */
const roof = (side: number): Block => ({
  size: [1.5, 0.1, 1.6],
  at: [side * 0.5, 1.42, 0],
  colour: STEEL,
  turn: [0, 0, -side * SLOPE],
});

const house: readonly Block[] = [
  { size: [1.7, 1.15, 1.3], at: [0, -0.1, 0], colour: STEEL },
  // A square on its corner is the gable.
  { size: [1.2, 1.2, 1.3], at: [0, 0.45, 0], colour: STEEL, turn: [0, 0, SLOPE] },
  roof(-1),
  roof(1),
  { size: [0.2, 0.6, 0.2], at: [0.5, 1.55, -0.3], colour: DARK_GREY },
  { size: [1.7, 0.07, 0.04], at: [0, 1.02, 0.66], colour: WHITE },
  { size: [0.26, 0.26, 0.04], at: [0, 1.2, 0.66], colour: WHITE },
  { size: [0.5, 0.92, 0.04], at: [-0.4, 0, 0.66], colour: WHITE },
  { size: [0.38, 0.86, 0.04], at: [-0.4, 0, 0.68], colour: DARK_GREY },
  { size: [0.52, 0.4, 0.04], at: [0.38, 0.52, 0.66], colour: WHITE },
  { size: [0.4, 0.28, 0.04], at: [0.38, 0.58, 0.68], colour: YELLOW },
  { size: [0.08, 0.6, 0.06], at: [-0.4, -0.1, PLATE.z - 0.06], colour: DARK_GREY },
  { size: [0.08, 0.6, 0.06], at: [0.4, -0.1, PLATE.z - 0.06], colour: DARK_GREY },
];

function inARow(all: InstancedMesh, y: number, z: number): InstancedMesh {
  const place = new Matrix4();
  for (const [i, x] of PLACES.entries()) all.setMatrixAt(i, place.makeTranslation(x, y, z));
  return all;
}

/** Three houses that are equal to the last board. Each of them is the only one of its kind. */
export function createUniqueHouses(): Extra {
  const view = new Group();
  view.add(
    inARow(repeat(buildBlocks(house), PLACES.length), 0, 0),
    inARow(repeat(createPlate(1.35, 0.65, UNIQUE), PLACES.length), PLATE.y, PLATE.z),
  );
  return {
    view,
    obstacles: PLACES.flatMap((x) => [
      { x: x - 0.4, z: 0, radius: 0.75 },
      { x: x + 0.4, z: 0, radius: 0.75 },
      { x: x - 0.35, z: PLATE.z, radius: 0.3 },
      { x: x + 0.35, z: PLATE.z, radius: 0.3 },
    ]),
  };
}
