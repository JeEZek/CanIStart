import type { Circle } from '../../core/walk.ts';
import type { Thing } from '../contract.ts';
import { finish, isRepaired, start, step } from './logic.ts';
import { DOOR_WALL, HALF, HOUSE, pointFrom } from './track.ts';
import { createStairsView } from './view.ts';

const EDGE = 0.45;

/** One in the middle and one in every corner make a square. */
const WALLS: readonly Circle[] = [
  { ...HOUSE, radius: HALF },
  ...[-1, 1].flatMap((right) =>
    [-1, 1].map((near) => ({
      ...pointFrom(HOUSE, DOOR_WALL, right * (HALF - EDGE), near * (HALF - EDGE)),
      radius: EDGE,
    })),
  ),
];

/** The flowers under the door. Later the stairs stand above them, so nobody walks through the stairs. */
const FLOWERS: readonly Circle[] = [0.5, 1.05, 1.6].map((out) => ({
  ...pointFrom(HOUSE, DOOR_WALL, 0, HALF + out),
  radius: 0.58,
}));

export const OBSTACLES: readonly Circle[] = [...WALLS, ...FLOWERS];

/** Stairs that lead to a blank wall. The visitor pushes them around the corner to the door. */
export function createStairs(): Thing {
  const { view, draw } = createStairsView();
  let stairs = start;
  return {
    view,
    obstacles: OBSTACLES,
    get isRepaired() {
      return isRepaired(stairs);
    },
    step(visitor) {
      stairs = step(stairs, visitor);
    },
    draw(share) {
      draw(stairs, share);
    },
    finish() {
      stairs = finish(stairs);
    },
  };
}
