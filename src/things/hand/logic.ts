import { type Grip, handsOf, type Point, stretchOf } from '../../core/grab.ts';
import type { Walker } from '../../core/walk.ts';
import { type Flight, flyAside, flyOver } from './flight.ts';
import { HOMES } from './sizes.ts';
import { follow, REST, type Spring, swing } from './spring.ts';

interface Finger {
  /** Its end. The finger always reaches from the hand to there, however far that is. */
  readonly tip: Spring;
  /** It has come off. */
  readonly flight: Flight | null;
}

export interface Hand {
  readonly fingers: readonly Finger[];
  /** The finger that the visitor can take or holds. */
  readonly chosen: number;
  /** How far the whole hand leans, for every meter of its height. */
  readonly lean: Spring;
  /** He is in the air right in front of the hand. One jump counts once. */
  readonly isTouched: boolean;
  readonly steps: number;
}

const REACH = 2.1;
const HIGH = 0.4;
/** So far away from the finger he can stand before it stretches, and here it comes off. */
const LEASH = { free: 1.75, most: 3.9 };
/** From here a finger notices him and bends down to him. */
const NOTICES = 3.1;
/** It comes so close to him, so high above the ground, but not farther than this from its root. */
const BOWS = { before: 0.42, high: 0.86, far: 1.35 };
const WAGS = { far: 0.06, haste: 0.13 };
/** Another finger must be so much nearer before he takes that one instead. */
const PREFERS = 0.2;
/** How a finger moves when it is let go, when it bows, and how the hand rocks. */
const SNAPS = { pull: 210, brake: 5.5 };
const BENDS = { pull: 70, brake: 11 };
const ROCKS = { pull: 170, brake: 4.2 };
const LEANS = 0.15;
/** The hand is glad that a finger is gone and shakes itself. */
const RELIEF = 2.1;

export const start: Hand = {
  fingers: HOMES.map(({ tip }) => ({ tip: { at: tip, speed: REST.speed }, flight: null })),
  chosen: 1,
  lean: REST,
  isTouched: false,
  steps: 0,
};

export const isRepaired = (hand: Hand): boolean => hand.fingers.every(({ flight }) => flight);

/** Where a finger grows out of the hand, which may lean. */
export function rootOf(i: number, lean: Point): Point {
  const { x, y, z } = HOMES[i]?.root ?? REST.at;
  return { x: x + lean.x * y, y, z: z + lean.z * y };
}

export function gripOf({ fingers, chosen, lean }: Hand): Grip | null {
  const finger = fingers[chosen];
  if (!finger || finger.flight) return null;
  return { at: finger.tip.at, root: rootOf(chosen, lean.at), ...LEASH };
}

const farFrom = (i: number, { x, z }: Walker): number => {
  const { root } = HOMES[i] ?? { root: REST.at };
  return Math.hypot(x - root.x, z - root.z);
};

/** The nearest finger that does not belong there. He does not change his mind for a few centimeters. */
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

/** One step of the hand. If he holds a finger, it is always the chosen one. */
export function step(hand: Hand, visitor: Walker, isHeld: boolean): Hand {
  const { lean } = hand;
  const steps = hand.steps + 1;
  const chosen = isHeld ? hand.chosen : choose(hand, visitor);
  const grip = isHeld ? gripOf(hand) : null;
  const stretch = grip ? stretchOf(grip, visitor) : 0;
  const isOff = stretch >= 1;
  const far = Math.hypot(visitor.x, visitor.z) || 1;
  const away = { x: visitor.x / far, y: 0, z: visitor.z / far };
  // Only space can hold something yet. Whoever plays without a keyboard still knocks a finger off with a jump.
  const isTouched = visitor.y > HIGH && Math.hypot(visitor.x, visitor.z) < REACH;
  const isKnocked = isTouched && !hand.isTouched;

  const fingers = hand.fingers.map((finger, i): Finger => {
    const { tip, flight } = finger;
    if (flight) return { tip, flight: { ...flight, age: flight.age + 1 } };
    if (i === chosen && isOff)
      return { tip, flight: flyOver(rootOf(i, lean.at), tip.at, away, visitor.y) };
    if (i === chosen && isKnocked) return flyOff(finger, i);
    if (i === chosen && isHeld) return { tip: follow(tip, handsOf(visitor, stretch)), flight };
    if (i === chosen && farFrom(i, visitor) < NOTICES)
      return { tip: swing(tip, bowTo(visitor, i, steps), BENDS), flight };
    return { tip: swing(tip, HOMES[i]?.tip ?? tip.at, SNAPS), flight };
  });

  const pulled = isOff ? 0 : stretch * LEANS;
  const rocked = swing(lean, { x: away.x * pulled, y: 0, z: away.z * pulled }, ROCKS);
  return { fingers, chosen, lean: isOff ? shake(rocked, away) : rocked, isTouched, steps };
}

/** Across to the direction in which he has pulled. */
const shake = ({ at, speed }: Spring, away: Point): Spring => ({
  at,
  speed: { x: speed.x + away.z * RELIEF, y: 0, z: speed.z - away.x * RELIEF },
});

/** All fingers that do not belong there fly off at once. */
export const finish = (hand: Hand): Hand =>
  isRepaired(hand) ? hand : { ...hand, fingers: hand.fingers.map(flyOff) };
