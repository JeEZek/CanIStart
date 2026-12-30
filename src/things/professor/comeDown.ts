import type { Wish } from '../../core/input.ts';
import type { Walker } from '../../core/walk.ts';
import { blowHim, CAUGHT, catchHim, dropHim, moveOn, pullHim } from './guest.ts';
import { isThere, loosen, WANTS } from './haul.ts';
import type { Cardboard } from './logic.ts';
import { seenFromHim } from './places.ts';
import { BURST, SLAM } from './wayDown.ts';

/** Whoever pulls from the side or from behind is not so far before the pedestal. The board does not come down on him. */
const BEFORE = 1.4;
/** His wish may turn so far without being a new one. This is the cosine. */
const SAME = 0.7;
/** So many steps after it has hit the ground the board lies still. */
const LIES = 30;

/** The board tips over, and he cannot hold it any more. */
export const letGo = (card: Cardboard, visitor: Walker, wish: Wish): Cardboard => ({
  ...card,
  fallen: 1,
  pulls: wish,
  guest: seenFromHim(visitor).before > BEFORE ? pullHim(visitor) : null,
});

/** Whoever still holds the key with which he has pulled does not mean to run away. */
function keeps(pulls: Wish | null, { right, ahead }: Wish): Wish | null {
  const wants = Math.hypot(right, ahead);
  if (!pulls || wants < WANTS) return null;
  const same = (pulls.right * right + pulls.ahead * ahead) / wants;
  return same > SAME * Math.hypot(pulls.right, pulls.ahead) ? pulls : null;
}

/** One step of the fall, and of what it does with the visitor. */
export function comeDown(card: Cardboard, visitor: Walker, wish: Wish): Cardboard {
  const fallen = card.fallen + 1;
  const pulls = keeps(card.pulls, wish);
  const isAway = wish.jump || (!pulls && Math.hypot(wish.right, wish.ahead) > WANTS);

  let guest =
    card.guest && isThere(card.guest.act, visitor)
      ? moveOn(card.guest, fallen, wish, isAway)
      : null;
  const isLate = fallen >= CAUGHT && fallen <= SLAM;
  if (isLate && (!guest || guest.fate === 'looks up')) guest = catchHim(visitor);
  if (!card.burst && !guest && fallen > SLAM + LIES) guest = dropHim(visitor);
  const isThrough = fallen >= BURST && guest !== null && guest.fate !== 'is blown';
  const burst = card.burst || (isThrough ? fallen : 0);
  if (fallen === SLAM && !guest) guest = blowHim(visitor);
  const haul = loosen(card.haul, visitor, fallen);
  return { ...card, haul, fallen, pulls, guest, burst, steps: card.steps + 1 };
}
