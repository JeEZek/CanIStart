import type { Circle } from '../../core/walk.ts';
import type { Models } from '../../shared/model.ts';
import { QUIET } from '../../shared/noise.ts';
import { solidSign } from '../../shared/sign.ts';
import type { Thing } from '../contract.ts';
import { finish, gripOf, isRepaired, step } from './logic.ts';
import { noisesOf } from './noises.ts';
import { type HeightAt, SIGN_AT } from './pool.ts';
import { start } from './state.ts';
import { actOf } from './throw.ts';
import { createSalmonView } from './view.ts';

const OBSTACLES: readonly Circle[] = solidSign(SIGN_AT);

/** Slices of salmon swim in the lake. The visitor throws each of them into the water, and out of the splash a fish leaps. */
export function createSalmon(models: Models, heightAt: HeightAt): Thing {
  const { view, draw } = createSalmonView(models);
  let now = start;
  /** The visitor is shown where the thing has put him one step ago. So the thing shows that step too. */
  let shown = start;
  let before = start;
  let noises = QUIET;
  return {
    view,
    obstacles: OBSTACLES,
    get isRepaired() {
      return isRepaired(now);
    },
    get grip() {
      return gripOf(now);
    },
    get act() {
      return actOf(now);
    },
    get noises() {
      return noises;
    },
    step(visitor, isHeld, wish) {
      before = shown;
      shown = now;
      now = step(now, { visitor, isHeld, wish, heightAt });
      noises = noisesOf(shown, now);
    },
    finish() {
      now = finish(now);
    },
    draw(share) {
      draw(before, shown, share);
    },
  };
}
