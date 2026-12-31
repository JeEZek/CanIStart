import type { Models } from '../../shared/model.ts';
import { QUIET } from '../../shared/noise.ts';
import { solidSign } from '../../shared/sign.ts';
import type { Thing } from '../contract.ts';
import { finish, gripOf, isRepaired, start, step } from './logic.ts';
import { createNoises } from './noises.ts';
import { floorAt, isClosed, slopeAt, WHOLE } from './solid.ts';
import { createFacadeView, SIGN_AT } from './view.ts';
import { UNTIL_WHOLE } from './walls.ts';

/** A house that is only a front. The visitor pulls the rest out over the family that sits in the rain. */
export function createFacade(models: Models): Thing {
  const { view, draw } = createFacadeView(models);
  const noisesOf = createNoises();
  const sign = solidSign(SIGN_AT);
  const untilWhole = [...UNTIL_WHOLE, ...sign];
  const whole = [...WHOLE, ...sign];
  let facade = start;
  let before = facade;
  let noises = QUIET;
  return {
    view,
    get obstacles() {
      return isClosed(facade) ? whole : untilWhole;
    },
    get isRepaired() {
      return isRepaired(facade);
    },
    get grip() {
      return gripOf(facade);
    },
    get noises() {
      return noises;
    },
    step(visitor, isHeld) {
      before = facade;
      facade = step(facade, visitor, isHeld);
      noises = noisesOf(before, facade, visitor);
    },
    finish() {
      facade = finish(facade);
    },
    draw(share) {
      draw(before, facade, share);
    },
    floorAt: (x, z) => floorAt(facade, { x, z }),
    slopeAt: (x, z) => slopeAt(facade, { x, z }),
  };
}
