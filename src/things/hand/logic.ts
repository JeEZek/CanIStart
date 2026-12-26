import type { Grip, Point } from '../../core/grab.ts';
import type { Walker } from '../../core/walk.ts';
import { type Flight, flyAside } from './flight.ts';
import { HOMES } from './sizes.ts';
import { REST, type Spring, swing } from './spring.ts';

interface Finger {
  /** Its end. The finger always reaches from the hand to there, however far that is. */
  readonly tip: Spring;
  /** It has come off. */
  readonly flight: Flight | null;
}

export interface Hand {
  readonly fingers: readonly Finger[];
  /** The finger that is nearest to the visitor. */
  readonly chosen: number;
  /** He is in the air right in front of the hand. One jump counts once. */
  readonly isTouched: boolean;
  readonly steps: number;
}

const REACH = 2.1;
const HIGH = 0.4;
/** So far away from the finger he can stand and take it. */
const LEASH = { free: 1.75 };
/** From here a finger notices him and bends down to him. */
const NOTICES = 3.1;
/** It comes so close to him, so high above the ground, but not farther than this from its root. */
const BOWS = { before: 0.42, high: 0.86, far: 1.35 };
const WAGS = { far: 0.06, haste: 0.13 };
/** Another finger must be so much nearer before that one bows instead. */
const PREFERS = 0.2;
/** How a finger moves when it goes back to its place, and when it bows. */
const SNAPS = { pull: 210, brake: 5.5 };
const BENDS = { pull: 70, brake: 11 };

export const start: Hand = {
  fingers: HOMES.map(({ tip }) => ({ tip: { at: tip, speed: REST.speed }, flight: null })),
  chosen: 1,
  isTouched: false,
  steps: 0,
};

export const isRepaired = (hand: Hand): boolean => hand.fingers.every(({ flight }) => flight);

export function gripOf({ fingers, chosen }: Hand): Grip | null {
  const finger = fingers[chosen];
  if (!finger || finger.flight) return null;
  return { at: finger.tip.at, root: HOMES[chosen]?.root ?? REST.at, ...LEASH };
}

const farFrom = (i: number, { x, z }: Walker): number => {
  const { root } = HOMES[i] ?? { root: REST.at };
  return Math.hypot(x - root.x, z - root.z);
};

/** The nearest finger that does not belong there. It does not change for a few centimeters. */
function choose({ fingers, chosen }: Hand, visitor: Walker): number {
  let best = fingers[chosen]?.flight === null ? chosen : -1;
  fingers.forEach(({ flight }, i) => {
    const isNearer = best < 0 || farFrom(i, visitor) < farFrom(best, visitor) - PREFERS;
    if (!flight && isNearer) best = i;
  });
  return best;
}

/** It bends down to him and wags a little. */
function bowTo(visitor: Walker, i: number, steps: number): Point {
  const { root } = HOMES[i] ?? { root: REST.at };
  const far = Math.max(0.01, farFrom(i, visitor));
  const part = Math.min(BOWS.far, far - BOWS.before) / far;
  return {
    x: root.x + (visitor.x - root.x) * part + Math.sin(steps * WAGS.haste) * WAGS.far,
    y: visitor.y + BOWS.high + Math.sin(steps * WAGS.haste * 2) * WAGS.far * 0.5,
    z: root.z + (visitor.z - root.z) * part,
  };
}

const flyOff = (finger: Finger, i: number): Finger =>
  finger.flight ? finger : { ...finger, flight: flyAside(HOMES[i]?.root ?? REST.at, i - 1) };

/** One step of the hand. Whoever jumps in front of it knocks one finger off that does not belong there. */
export function step(hand: Hand, visitor: Walker): Hand {
  const steps = hand.steps + 1;
  const chosen = choose(hand, visitor);
  const isTouched = visitor.y > HIGH && Math.hypot(visitor.x, visitor.z) < REACH;
  const isKnocked = isTouched && !hand.isTouched;
  const fingers = hand.fingers.map((finger, i): Finger => {
    const { tip, flight } = finger;
    if (flight) return { tip, flight: { ...flight, age: flight.age + 1 } };
    if (i === chosen && isKnocked) return flyOff(finger, i);
    if (i === chosen && farFrom(i, visitor) < NOTICES)
      return { tip: swing(tip, bowTo(visitor, i, steps), BENDS), flight };
    return { tip: swing(tip, HOMES[i]?.tip ?? tip.at, SNAPS), flight };
  });
  return { fingers, chosen, isTouched, steps };
}

/** All fingers that do not belong there fly off at once. */
export const finish = (hand: Hand): Hand =>
  isRepaired(hand) ? hand : { ...hand, fingers: hand.fingers.map(flyOff) };
