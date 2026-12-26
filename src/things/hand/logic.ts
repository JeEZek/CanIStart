import type { Walker } from '../../core/walk.ts';
import { type Flight, flyAside } from './flight.ts';
import { HOMES } from './sizes.ts';

interface Finger {
  /** It has come off. */
  readonly flight: Flight | null;
}

export interface Hand {
  readonly fingers: readonly Finger[];
  /** He is in the air right in front of the hand. One jump counts once. */
  readonly isTouched: boolean;
}

const REACH = 2.1;
const HIGH = 0.4;

export const start: Hand = { fingers: HOMES.map(() => ({ flight: null })), isTouched: false };

export const isRepaired = (hand: Hand): boolean => hand.fingers.every(({ flight }) => flight);

function flyOff(finger: Finger, i: number): Finger {
  const home = HOMES[i];
  return finger.flight || !home ? finger : { flight: flyAside(home.root, i - 1) };
}

/** One step of the hand. Whoever jumps in front of it knocks one finger off that does not belong there. */
export function step(hand: Hand, { x, y, z }: Walker): Hand {
  const isTouched = y > HIGH && Math.hypot(x, z) < REACH;
  const isKnocked = isTouched && !hand.isTouched;
  const next = isKnocked ? hand.fingers.findLastIndex(({ flight }) => !flight) : -1;
  const fingers = hand.fingers.map((finger, i): Finger => {
    const { flight } = finger;
    if (flight) return { flight: { ...flight, age: flight.age + 1 } };
    return i === next ? flyOff(finger, i) : finger;
  });
  return { fingers, isTouched };
}

/** All fingers that do not belong there fly off at once. */
export const finish = (hand: Hand): Hand =>
  isRepaired(hand) ? hand : { ...hand, fingers: hand.fingers.map(flyOff) };
