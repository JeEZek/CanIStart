import type { Thing } from '../contract.ts';
import { finish, isRepaired, start, touch } from './logic.ts';
import { createHandView } from './view.ts';

/** A hand with eight fingers. The visitor jumps and knocks three of them off. */
export function createHand(): Thing {
  const { view, draw } = createHandView();
  let hand = start;
  let steps = 0;
  return {
    view,
    obstacles: [{ x: 0, z: 0, radius: 0.8 }],
    get isRepaired() {
      return isRepaired(hand);
    },
    step(visitor) {
      steps++;
      hand = touch(hand, visitor);
    },
    finish() {
      hand = finish(hand);
    },
    draw(share) {
      draw(hand, steps, share);
    },
  };
}
