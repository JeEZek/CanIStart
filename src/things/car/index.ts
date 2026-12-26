import type { Models } from '../../shared/model.ts';
import type { Thing } from '../contract.ts';
import { finish, isRepaired, start, step } from './logic.ts';
import { createCarView } from './view.ts';

/** A car on square wheels. The visitor pushes it along its road until they are round. */
export function createCar(models: Models): Thing {
  const { view, draw } = createCarView(models);
  let car = start;
  let steps = 0;
  return {
    view,
    obstacles: [],
    get isRepaired() {
      return isRepaired(car);
    },
    step(visitor) {
      steps++;
      car = step(car, visitor);
    },
    finish() {
      car = finish(car);
    },
    draw(share) {
      draw(car, steps, share);
    },
  };
}
