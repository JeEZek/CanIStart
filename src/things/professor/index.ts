import type { Models } from '../../shared/model.ts';
import type { Thing } from '../contract.ts';
import { AFTER_IT, OBSTACLES } from './spots.ts';
import { finish, gripOf, isRepaired, start, step } from './tapeLogic.ts';
import { createProfessorView } from './view.ts';

/** A famous professor made of cardboard. The visitor pulls off the tape that holds him, then the real one is seen. */
export function createProfessor(models: Models): Thing {
  const { view, step: stepView, draw } = createProfessorView(models);
  let card = start;
  return {
    view,
    get obstacles() {
      return isRepaired(card) ? AFTER_IT : OBSTACLES;
    },
    get isRepaired() {
      return isRepaired(card);
    },
    get grip() {
      return gripOf(card);
    },
    step(visitor, isHeld) {
      card = step(card, visitor, isHeld);
      stepView(card);
    },
    finish() {
      card = finish(card);
    },
    draw(share) {
      draw(card, share);
    },
  };
}
