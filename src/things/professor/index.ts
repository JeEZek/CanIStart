import { STILL, type Walker } from '../../core/walk.ts';
import type { Models } from '../../shared/model.ts';
import { QUIET } from '../../shared/noise.ts';
import type { Thing } from '../contract.ts';
import { hasMoved, obstaclesAt } from './crowd.ts';
import { finish, gripOf, isRepaired, start, step } from './logic.ts';
import { floorOn } from './lying.ts';
import { noisesOf } from './noises.ts';
import { createProfessorView } from './view.ts';
import { SLAM } from './wayDown.ts';

/** From farther away nobody sees the smallest things. That saves draw calls. */
const CLOSE = 18;

/** A famous professor who is only a photo board. The visitor pulls it over with a rope, right onto himself, then the real one is seen. */
export function createProfessor(models: Models): Thing {
  const { view, step: stepView, draw } = createProfessorView(models);
  let card = start;
  let visitor: Walker = STILL;
  let obstacles = obstaclesAt(0);
  let noises = QUIET;
  return {
    view,
    get obstacles() {
      return obstacles;
    },
    get isRepaired() {
      return isRepaired(card);
    },
    get grip() {
      return gripOf(card);
    },
    get act() {
      return card.guest?.act ?? card.haul.tug?.act ?? null;
    },
    get noises() {
      return noises;
    },
    step(now, isHeld, wish) {
      visitor = now;
      const before = card;
      card = step(card, visitor, isHeld, wish);
      noises = noisesOf(before, card);
      if (hasMoved(card.fallen)) obstacles = obstaclesAt(card.fallen);
      stepView(card);
    },
    finish() {
      card = finish(card);
    },
    floorAt: (x, z) =>
      card.fallen < SLAM ? Number.NEGATIVE_INFINITY : floorOn({ x, z }, card.burst > 0),
    draw(share) {
      draw(card, share, Math.hypot(visitor.x, visitor.z) < CLOSE);
    },
  };
}
