import { STEP_SECONDS } from '../../core/steps.ts';
import { type Circle, STILL, type Walker } from '../../core/walk.ts';
import type { Thing } from '../contract.ts';
import { FENCE, floorAt, isOnRoof } from './floor.ts';
import { type Friend, moveFriend } from './friend.ts';
import { finish, isRepaired, start, step } from './logic.ts';
import { isBehindHouse, isBehindStairs } from './sight.ts';
import { pointFrom } from './track.ts';
import { createStairsView, SIGN_AT } from './view.ts';

const SIGN: readonly Circle[] = [-0.95, 0, 0.95].map((side) => ({
  ...pointFrom(SIGN_AT, SIGN_AT.turn, side, 0),
  radius: 0.3,
}));

export const OBSTACLES: readonly Circle[] = [...FENCE, ...SIGN];

/** Stairs that lead to a blank wall. The visitor pushes them around the corner to the door. */
export function createStairs(): Thing {
  const { view, draw } = createStairsView();
  let stairs = start;
  let friend: Friend | null = null;
  let steps = 0;
  let since = 0;
  let visitor: Walker = STILL;
  return {
    view,
    obstacles: OBSTACLES,
    get isRepaired() {
      return isRepaired(stairs);
    },
    step(now) {
      visitor = now;
      steps++;
      stairs = step(stairs, visitor);
      if (isRepaired(stairs)) {
        since += STEP_SECONDS;
        friend = moveFriend(friend, since, visitor, isOnRoof(visitor));
      }
    },
    draw(share) {
      const seen = {
        isBehindHouse: isBehindHouse(visitor),
        isBehindStairs: isBehindStairs(stairs.way, visitor),
        isOnRoof: isOnRoof(visitor),
      };
      draw({ stairs, friend, ...seen }, steps, share);
    },
    finish() {
      stairs = finish(stairs);
    },
    floorAt: (x, z) => floorAt(isRepaired(stairs), { x, z }),
  };
}
