import { STEP_SECONDS } from '../../core/steps.ts';
import { STILL, type Walker } from '../../core/walk.ts';
import type { Models } from '../../shared/model.ts';
import { QUIET } from '../../shared/noise.ts';
import type { Thing } from '../contract.ts';
import { floorAt, isOnRoof } from './floor.ts';
import { type Friend, moveFriend } from './friend.ts';
import { actOf, finish, gripOf, isRepaired, start, step } from './logic.ts';
import { noiseOfDoor, noisesOf } from './noises.ts';
import { AFTER_IT, OBSTACLES } from './obstacles.ts';
import { standsAt } from './roll.ts';
import { createStairsView } from './view.ts';

/** Stairs that lead to a blank wall. The visitor pushes them, hops on and rides around the corner to the door. */
export function createStairs(models: Models): Thing {
  const { view, step: raiseDust, draw } = createStairsView(models);
  let stairs = start;
  let before = stairs;
  let friend: Friend | null = null;
  let since = 0;
  let visitor: Walker = STILL;
  let noises = QUIET;
  return {
    view,
    get obstacles() {
      return isRepaired(stairs) ? AFTER_IT : OBSTACLES;
    },
    get isRepaired() {
      return isRepaired(stairs);
    },
    get grip() {
      return gripOf(stairs);
    },
    get act() {
      return actOf(stairs);
    },
    get noises() {
      return noises;
    },
    step(now, _, wish) {
      visitor = now;
      before = stairs;
      stairs = step(stairs, visitor, wish);
      raiseDust(before, stairs);
      noises = noisesOf(before, stairs);
      if (isRepaired(stairs)) {
        since += STEP_SECONDS;
        noises = [...noises, ...noiseOfDoor(since - STEP_SECONDS, since)];
        friend = moveFriend(friend, since, visitor, isOnRoof(visitor));
      }
    },
    draw(share) {
      draw({ before, stairs, friend, isOnRoof: isOnRoof(visitor) }, share);
    },
    finish() {
      stairs = finish(stairs);
    },
    floorAt: (x, z) => floorAt(standsAt(stairs.roll), { x, z }),
  };
}
