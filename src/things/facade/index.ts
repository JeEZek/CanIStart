import type { Circle } from '../../core/walk.ts';
import type { Models } from '../../shared/model.ts';
import type { Thing } from '../contract.ts';
import { FULL, fromHouse, SANDBAG, TABLE } from './frame.ts';
import { finish, gripOf, isRepaired, start, step } from './logic.ts';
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
export function createFacade(models: Models): Thing {
  const { view, draw } = createFacadeView(models);
  let before = start;
  let facade = start;
  let steps = 0;
  return {
    view,
    obstacles: [
      ...FRONT,
      { ...fromHouse(TABLE), radius: 0.9 },
      { ...fromHouse(SANDBAG), radius: 0.15 },
      ...SIGN,
    ],
    get isRepaired() {
      return isRepaired(facade);
    },
    get grip() {
      return gripOf(facade);
    },
    step(visitor, isHeld) {
      steps++;
      before = facade;
      facade = step(facade, visitor, isHeld);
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
