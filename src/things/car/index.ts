import { STILL, type Walker } from '../../core/walk.ts';
import type { Models } from '../../shared/model.ts';
import type { Thing } from '../contract.ts';
import { finish, floorAt, gripOf, isRepaired, start, step } from './logic.ts';
import { createCarView, SIGN_AT } from './view.ts';

/** The sign stands still. The car does not, so `floorAt` says where nobody can walk because of it. */
const SIGN = [-0.95, 0, 0.95].map((side) => ({ x: SIGN_AT.x + side, z: SIGN_AT.z, radius: 0.3 }));

/** A car on square wheels. The visitor pulls it along its ring until they are round, and then it never stops again. */
export function createCar(models: Models): Thing {
  const { view, draw } = createCarView(models);
  let car = start;
  let before = car;
  let visitor: Walker = STILL;
  return {
    view,
    obstacles: SIGN,
    get isRepaired() {
      return isRepaired(car);
    },
    get grip() {
      return gripOf(car);
    },
    step(now, isHeld) {
      visitor = now;
      before = car;
      car = step(car, visitor, isHeld);
    },
    finish() {
      car = finish(car);
    },
    draw(share) {
      draw(before, car, share);
    },
    floorAt: (x, z) => floorAt(car, visitor, { x, z }),
  };
}
