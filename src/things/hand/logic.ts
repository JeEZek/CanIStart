import type { Walker } from '../../core/walk.ts';
import { EXTRA_FINGERS } from './sizes.ts';

export interface Hand {
  readonly extraFingers: number;
  /** He is in the air right in front of the hand. One jump counts once. */
  readonly isTouched: boolean;
}

const REACH = 2.1;
const HIGH = 0.4;

export const start: Hand = { extraFingers: EXTRA_FINGERS, isTouched: false };

export const isRepaired = (hand: Hand): boolean => hand.extraFingers === 0;

/** Whoever jumps in front of the hand knocks one finger off that does not belong there. */
export function touch(hand: Hand, { x, y, z }: Walker): Hand {
  const isTouched = y > HIGH && Math.hypot(x, z) < REACH;
  if (isTouched === hand.isTouched) return hand;
  const knocked = isTouched && !isRepaired(hand) ? 1 : 0;
  return { extraFingers: hand.extraFingers - knocked, isTouched };
}

/** All fingers that do not belong there fly off at once. */
export const finish = (hand: Hand): Hand =>
  isRepaired(hand) ? hand : { ...hand, extraFingers: 0 };
