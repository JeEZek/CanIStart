import type { Models } from '../../shared/model.ts';
import type { Thing } from '../contract.ts';
import { finish, isRepaired, start, step } from './logic.ts';
import { OBSTACLES } from './spots.ts';
import { createProfessorView } from './view.ts';

/** A famous professor made of cardboard. The visitor runs into him until he falls, then the real one is seen. */
export function createProfessor(models: Models): Thing {
  const { view, step: stepView, draw } = createProfessorView(models);
  let card = start;
  let steps = 0;
  return {
    view,
    obstacles: OBSTACLES,
    get isRepaired() {
      return isRepaired(card);
    },
    step(visitor) {
      steps++;
      card = step(card, visitor);
      stepView(card);
    },
    finish() {
      card = finish(card);
    },
    draw(share) {
      draw(card, steps, share);
    },
  };
}
