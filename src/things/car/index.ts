import { STILL, type Walker } from '../../core/walk.ts';
import type { Models } from '../../shared/model.ts';
import type { Thing } from '../contract.ts';
import { finish, floorAt, gripOf, isRepaired, start, step } from './logic.ts';
import { createCarView } from './view.ts';

/** A car on square wheels. The visitor pushes it along its road until they are round. */
export function createCar(models: Models): Thing {
  const { view, draw } = createCarView(models);
  let car = start;
  let before = car;
  let visitor: Walker = STILL;
  return {
    view,
    // It moves, so `floorAt` says where nobody can walk.
    obstacles: [],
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
