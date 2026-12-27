import type { Models } from '../../shared/model.ts';
import type { Thing } from '../contract.ts';
import { OBSTACLES } from './layout.ts';
import { finish, isRepaired, start, step } from './logic.ts';
import { createPizzaView } from './view.ts';

/** A pizza full of glue. A slice sticks to the visitor, and he runs away until the last thread tears. */
export function createPizza({ pizza: model }: Models): Thing {
  const { view, draw } = createPizzaView(model);
  let before = start;
  let pizza = start;
  let steps = 0;
  return {
    view,
    obstacles: OBSTACLES,
    get isRepaired() {
      return isRepaired(pizza);
    },
    step(visitor) {
      steps++;
      before = pizza;
      pizza = step(pizza, visitor);
    },
    finish() {
      pizza = finish(pizza);
    },
    draw(share) {
      draw(before, pizza, steps, share);
    },
  };
}
