import type { Circle } from '../../core/walk.ts';
import type { Thing } from '../contract.ts';
import { FULL, finish, fromHouse, isRepaired, start, step } from './logic.ts';
import { createFacadeView } from './view.ts';

const FRONT: readonly Circle[] = [-1.5, -1, -0.5, 0, 0.5, 1, 1.5].map((x) => ({
  ...fromHouse({ x, deep: 0 }),
  radius: 0.3,
}));

/** A house that is only a front. The visitor pulls the rest out of it. */
export function createFacade(): Thing {
  const { view, draw } = createFacadeView();
  let before = start;
  let facade = start;
  let steps = 0;
  return {
    view,
    obstacles: FRONT,
    get isRepaired() {
      return isRepaired(facade);
    },
    step(visitor) {
      steps++;
      before = facade;
      facade = step(facade, visitor);
    },
    finish() {
      facade = finish(facade);
    },
    draw(share) {
      const depth = before.depth + (facade.depth - before.depth) * share;
      draw(facade, Math.min(FULL, depth), steps, share);
    },
  };
}
