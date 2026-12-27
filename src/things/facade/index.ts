import type { Circle } from '../../core/walk.ts';
import type { Models } from '../../shared/model.ts';
import type { Thing } from '../contract.ts';
import { TOP } from './frame.ts';
import { finish, gripOf, isRepaired, start, step, stopsAt } from './logic.ts';
import { createFacadeView, SIGN_AT } from './view.ts';
import { ALWAYS_THERE } from './walls.ts';

const SIGN: readonly Circle[] = [-0.95, 0, 0.95].map((side) => ({
  x: SIGN_AT.x + side,
  z: SIGN_AT.z,
  radius: 0.3,
}));

/** A house that is only a front. The visitor pulls the rest out over the family that sits in the rain. */
export function createFacade(models: Models): Thing {
  const { view, draw } = createFacadeView(models);
  let facade = start;
  let before = facade;
  return {
    view,
    obstacles: [...ALWAYS_THERE, ...SIGN],
    get isRepaired() {
      return isRepaired(facade);
    },
    get grip() {
      return gripOf(facade);
    },
    step(visitor, isHeld) {
      before = facade;
      facade = step(facade, visitor, isHeld);
    },
    finish() {
      facade = finish(facade);
    },
    draw(share) {
      draw(before, facade, share);
    },
    // Nobody can climb up to the roof, so a wall is only ground that is too high.
    floorAt: (x, z) => (stopsAt(facade, { x, z }) ? TOP : Number.NEGATIVE_INFINITY),
  };
}
