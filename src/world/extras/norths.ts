import { Group } from 'three/webgpu';
import { buildBlocks } from '../../shared/blocks.ts';
import { createPlate } from '../../shared/board.ts';
import { DARK_GREY, LIGHT_GREY } from '../../shared/colours.ts';
import type { Extra } from './contract.ts';
import { NORTH, NORTH_PLATE } from './texts.ts';

const HEIGHTS = [2.15, 1.6];

/** A signpost with two arrows in opposite directions. Both show north. */
export function createNorths(): Extra {
  const view = new Group();
  const arrows = HEIGHTS.map((y, i) => {
    const side = i === 0 ? 1 : -1;
    const words = createPlate(1.35, 0.4, NORTH, LIGHT_GREY);
    words.position.set(side * 0.2, y, 0.1);
    view.add(words);
    return [
      { size: [1.45, 0.46, 0.12], at: [side * 0.2, y - 0.23, 0], colour: LIGHT_GREY },
      {
        size: [0.33, 0.33, 0.12],
        at: [side * 0.93, y - 0.165, 0],
        colour: LIGHT_GREY,
        turn: [0, 0, Math.PI / 4],
      },
    ] as const;
  });
  const plate = createPlate(1.05, 0.34, NORTH_PLATE);
  plate.position.set(0, 1.12, 0.1);
  view.add(
    plate,
    buildBlocks([
      { size: [0.14, 2.6, 0.12], at: [0, -0.1, 0], colour: DARK_GREY },
      ...arrows.flat(),
    ]),
  );
  return { view, obstacles: [{ x: 0, z: 0, radius: 0.2 }] };
}
