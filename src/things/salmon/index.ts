import type { Models } from '../../shared/model.ts';
import type { Thing } from '../contract.ts';
import { finish, isRepaired, start, step } from './logic.ts';
import { createSalmonView } from './view.ts';

/** Slices of salmon swim in the lake. Whoever touches one makes it jump, and a living fish falls back. */
export function createSalmon(models: Models): Thing {
  const { view, draw } = createSalmonView(models);
  let before = start;
  let now = start;
  let steps = 0;
  return {
    view,
    obstacles: [],
    get isRepaired() {
      return isRepaired(now);
    },
    step(visitor) {
      steps++;
      before = now;
      now = step(now, visitor);
    },
    finish() {
      now = finish(now);
    },
    draw(share) {
      draw(before, now, steps, share);
    },
  };
}
