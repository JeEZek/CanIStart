import type { Circle } from '../../core/walk.ts';
import { solidSign } from '../../shared/sign.ts';
import type { Thing } from '../contract.ts';
import { finish, gripOf, isRepaired, start, step } from './logic.ts';
import { createHandView, SIGN_AT } from './view.ts';

/**
 * Whoever takes a finger from the front and pulls it to the back and to the right runs into the sign. If its circles
 * followed the board, he would stand still there and the finger would never come off. They are turned so much more, so he slides past.
 */
const TURNS_MORE = 0.25;
export const OBSTACLES: readonly Circle[] = [
  { x: 0, z: 0, radius: 0.8 },
  ...solidSign({ ...SIGN_AT, turn: SIGN_AT.turn - TURNS_MORE }),
];

/** A hand with eight fingers. The visitor takes the three that do not belong there and pulls them off. */
export function createHand(): Thing {
  const { view, draw } = createHandView();
  let hand = start;
  let before = hand;
  return {
    view,
    obstacles: OBSTACLES,
    get isRepaired() {
      return isRepaired(hand);
    },
    get grip() {
      return gripOf(hand);
    },
    step(visitor, isHeld) {
      before = hand;
      hand = step(hand, visitor, isHeld);
    },
    finish() {
      hand = finish(hand);
    },
    draw(share) {
      draw(before, hand, share);
    },
  };
}
