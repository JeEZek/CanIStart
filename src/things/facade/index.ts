import type { Circle } from '../../core/walk.ts';
import type { Thing } from '../contract.ts';
import { FULL, finish, fromHouse, isRepaired, start, step, TABLE } from './logic.ts';
import { isBehindHouse } from './sight.ts';
import { createFacadeView, SIGN_AT } from './view.ts';

const FRONT: readonly Circle[] = [-1.5, -1, -0.5, 0, 0.5, 1, 1.5].map((x) => ({
  ...fromHouse({ x, deep: 0 }),
  radius: 0.3,
}));
const SIGN: readonly Circle[] = [-0.95, 0, 0.95].map((side) => ({
  x: SIGN_AT.x + side,
  z: SIGN_AT.z,
  radius: 0.3,
}));

/** A house that is only a front. The visitor pulls the rest out over the family that sits in the rain. */
export function createFacade(): Thing {
  const { view, draw } = createFacadeView();
  let before = start;
  let facade = start;
  let isHiding = false;
  let steps = 0;
  return {
    view,
    obstacles: [...FRONT, { ...fromHouse(TABLE), radius: 0.9 }, ...SIGN],
    get isRepaired() {
      return isRepaired(facade);
    },
    step(visitor) {
      steps++;
      before = facade;
      facade = step(facade, visitor);
      isHiding = isBehindHouse(facade.depth, visitor);
    },
    finish() {
      facade = finish(facade);
    },
    draw(share) {
      const depth = before.depth + (facade.depth - before.depth) * share;
      draw(facade, isHiding, Math.min(FULL, depth), steps, share);
    },
  };
}
