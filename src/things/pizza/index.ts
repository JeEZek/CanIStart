import type { Models } from '../../shared/model.ts';
import type { Thing } from '../contract.ts';
import { OBSTACLES } from './layout.ts';
import { finish, gripOf, isRepaired, start, step } from './logic.ts';
import { createPizzaView } from './view.ts';

/** A pizza full of glue. The visitor takes a slice by its orange crust and pulls until the last thread tears. */
export function createPizza({ pizza: model }: Models): Thing {
  const { view, draw } = createPizzaView(model);
  let pizza = start;
  let before = pizza;
  return {
    view,
    obstacles: OBSTACLES,
    get isRepaired() {
      return isRepaired(pizza);
    },
    get grip() {
      return gripOf(pizza);
    },
    step(visitor, isHeld) {
      before = pizza;
      pizza = step(pizza, visitor, isHeld);
    },
    finish() {
      pizza = finish(pizza);
    },
    draw(share) {
      draw(before, pizza, share);
    },
  };
}
