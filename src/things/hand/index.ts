import type { Thing } from '../contract.ts';
import { finish, gripOf, isRepaired, start, step } from './logic.ts';
import { createHandView } from './view.ts';

/** A hand with eight fingers. The visitor jumps and knocks three of them off. */
export function createHand(): Thing {
  const { view, draw } = createHandView();
  let hand = start;
  let before = hand;
  return {
    view,
    obstacles: [{ x: 0, z: 0, radius: 0.8 }],
    get isRepaired() {
      return isRepaired(hand);
    },
    get grip() {
      return gripOf(hand);
    },
    step(visitor) {
      before = hand;
      hand = step(hand, visitor);
    },
    finish() {
      hand = finish(hand);
    },
    draw(share) {
      draw(before, hand, share);
    },
  };
}
