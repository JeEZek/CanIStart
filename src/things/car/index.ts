import type { Thing } from '../contract.ts';
import { isRepaired, start, step } from './logic.ts';
import { createCarView } from './view.ts';

/** A car on square wheels. The visitor pushes it along its road until they are round. */
export function createCar(): Thing {
  const { view, draw } = createCarView();
  let car = start;
  return {
    view,
    obstacles: [],
    get isRepaired() {
      return isRepaired(car);
    },
    step(visitor) {
      car = step(car, visitor);
    },
    draw(share) {
      draw(car, share);
    },
  };
}
