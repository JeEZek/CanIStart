import { STILL, type Walker } from '../../core/walk.ts';
import type { Models } from '../../shared/model.ts';
import { solidSign } from '../../shared/sign.ts';
import type { Thing } from '../contract.ts';
import { finish, floorAt, gripOf, isRepaired, start, step } from './logic.ts';
import { createCarView, SIGN_AT } from './view.ts';

/** A car on square wheels. The visitor pulls it along its ring until they are round, and then it never stops again. */
export function createCar(models: Models): Thing {
  const { view, draw } = createCarView(models);
  let car = start;
  let before = car;
  let visitor: Walker = STILL;
  return {
    view,
    // Only the sign stands still. The car does not, so `floorAt` says where nobody can walk because of it.
    obstacles: solidSign(SIGN_AT),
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
