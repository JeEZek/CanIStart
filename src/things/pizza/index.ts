import type { Models } from '../../shared/model.ts';
import { QUIET } from '../../shared/noise.ts';
import type { Thing } from '../contract.ts';
import { AFTER_IT, OBSTACLES } from './layout.ts';
import { finish, gripOf, isRepaired, start, step } from './logic.ts';
import { noisesOf } from './noises.ts';
import { createPizzaView } from './view.ts';

/** A pizza full of glue. The visitor takes a slice by its orange crust and pulls until the last thread tears. */
export function createPizza({ pizza: model }: Models): Thing {
  const { view, draw } = createPizzaView(model);
  let pizza = start;
  let before = pizza;
  let noises = QUIET;
  return {
    view,
    get obstacles() {
      return isRepaired(pizza) ? AFTER_IT : OBSTACLES;
    },
    get isRepaired() {
      return isRepaired(pizza);
    },
    get grip() {
      return gripOf(pizza);
    },
    get noises() {
      return noises;
    },
    step(visitor, isHeld) {
      before = pizza;
      pizza = step(pizza, visitor, isHeld);
      noises = noisesOf(before, pizza);
    },
    finish() {
      pizza = finish(pizza);
    },
    draw(share) {
      draw(before, pizza, share);
    },
  };
}
