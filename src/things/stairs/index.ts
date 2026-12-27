import { STEP_SECONDS } from '../../core/steps.ts';
import { type Circle, STILL, type Walker } from '../../core/walk.ts';
import type { Models } from '../../shared/model.ts';
import type { Thing } from '../contract.ts';
import { FENCE, floorAt, isOnRoof } from './floor.ts';
import { type Friend, moveFriend } from './friend.ts';
import { finish, gripOf, isRepaired, start, step } from './logic.ts';
import { standsAt } from './roll.ts';
import { pointFrom } from './track.ts';
import { createStairsView, SIGN_AT } from './view.ts';

const SIGN: readonly Circle[] = [-0.95, 0, 0.95].map((side) => ({
  ...pointFrom(SIGN_AT, SIGN_AT.turn, side, 0),
  radius: 0.3,
}));

/** The lady at the picnic and her basket. */
const PICNIC: readonly Circle[] = [
  { x: 4.45, z: 1.12, radius: 0.28 },
  { x: 3.57, z: 0.7, radius: 0.22 },
];

/** On the roof stand a chimney and a cactus. Below them is the house, so from the ground nobody touches them. */
const ON_THE_ROOF: readonly Circle[] = [
  { x: 1.4, z: -1.96, radius: 0.22 },
  { x: -1.39, z: -1.8, radius: 0.22 },
];

export const OBSTACLES: readonly Circle[] = [...FENCE, ...SIGN, ...PICNIC, ...ON_THE_ROOF];

/** Stairs that lead to a blank wall. The visitor takes them by a rail and pulls them around the corner to the door. */
export function createStairs(models: Models): Thing {
  const { view, draw } = createStairsView(models);
  let stairs = start;
  let before = stairs;
  let friend: Friend | null = null;
  let since = 0;
  let visitor: Walker = STILL;
  return {
    view,
    obstacles: OBSTACLES,
    get isRepaired() {
      return isRepaired(stairs);
    },
    get grip() {
      return gripOf(stairs);
    },
    step(now, isHeld) {
      visitor = now;
      before = stairs;
      stairs = step(stairs, visitor, isHeld);
      if (isRepaired(stairs)) {
        since += STEP_SECONDS;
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
