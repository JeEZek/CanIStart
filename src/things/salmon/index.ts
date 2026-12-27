import type { Circle } from '../../core/walk.ts';
import type { Models } from '../../shared/model.ts';
import { solidSign } from '../../shared/sign.ts';
import type { Thing } from '../contract.ts';
import { finish, gripOf, isRepaired, start, step } from './logic.ts';
import { createSalmonView, SIGN_AT } from './view.ts';

export const OBSTACLES: readonly Circle[] = solidSign(SIGN_AT);

/** Slices of salmon swim in the lake. The visitor catches one by its tail and pulls it out, and a living fish falls back. */
export function createSalmon(models: Models): Thing {
  const { view, draw } = createSalmonView(models);
  let before = start;
  let now = start;
  let steps = 0;
  return {
    view,
    obstacles: OBSTACLES,
    get isRepaired() {
      return isRepaired(now);
    },
    get grip() {
      return gripOf(now);
    },
    step(visitor, isHeld) {
      steps++;
      before = now;
      now = step(now, visitor, isHeld);
    },
    finish() {
      now = finish(now);
    },
    draw(share) {
      draw(before, now, steps, share);
    },
  };
}
