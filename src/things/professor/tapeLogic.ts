import { type Grip, stretchOf } from '../../core/grab.ts';
import type { Walker } from '../../core/walk.ts';
import { DONE } from './fall.ts';
import { ENDS, isHidden, PEDESTAL, seenFromHim } from './spots.ts';
import { hang, isOff, leashOf, PARTS, STRIPS, type Strip, stretch } from './strip.ts';
import { STILL, type Swing, swing } from './swing.ts';

export interface Cardboard {
  readonly strips: readonly Strip[];
  /** The strip that the visitor can take or holds, -1 if he reaches none. */
  readonly chosen: number;
  /** How far he stretches it right now, from 0 to 1. */
  readonly pull: number;
  /** How far the professor leans back, how far he tips to his right, and how far he turns on his pedestal. */
  readonly lean: Swing;
  readonly tilt: Swing;
  readonly turn: Swing;
  /** How excited the people around him are, from 0 to 1. */
  readonly thrill: number;
  /** For so many steps he has been falling. 0 while he stands. */
  readonly fallen: number;
  readonly steps: number;
}

/** Another strip must be so much nearer before he takes that one instead. */
const PREFERS = 0.2;
/** From here on a loose end beckons to him. */
const NOTICES = 5.5;
/** How far the professor leans to whoever pulls while one, two or three strips hold him, and how far he tips to his side. */
const LEANS = [0, 0.55, 0.42, 0.34];
const TILTS = 0.16;
/** Pulled at one of his ends he turns around, so much for every meter from his middle. */
const TURNS = 0.24;
const ROCKS = { pull: 42, brake: 2.6 };
/** So hard he jerks back whenever a part of the tape comes off. */
const JERK = 1.3;
/** Whoever touches the pedestal makes him lean away so far. */
const TOUCH = { near: 0.42, leans: 0.07 };
const THRILLS = { grows: 0.1, fades: 0.025 };
const UPRIGHT = { lean: 0, tilt: 0, turn: 0 };

export const start: Cardboard = {
  strips: STRIPS,
  chosen: 1,
  pull: 0,
  lean: STILL,
  tilt: STILL,
  turn: STILL,
  thrill: 0,
  fallen: 0,
  steps: 0,
};

/** So many strips still hold him. */
export const holding = ({ strips }: Cardboard): number =>
  strips.filter((strip) => !isOff(strip)).length;

export const isRepaired = ({ fallen }: Cardboard): boolean => fallen >= DONE;

/** Only the last strip throws the visitor over when it comes off. */
export function gripOf(card: Cardboard): Grip | null {
  const strip = card.strips[card.chosen];
  if (!strip || isOff(strip)) return null;
  return { ...leashOf(strip, card.chosen), isSoft: holding(card) > 1 };
}

/** The nearest loose end to which he can run. He does not change his mind for a few centimeters. */
function choose({ strips, chosen }: Cardboard, visitor: Walker): number {
  const far = strips.map((strip, i) => {
    const end = ENDS[i] ?? strip.end;
    if (isOff(strip) || isHidden(visitor, end)) return Number.POSITIVE_INFINITY;
    return Math.hypot(visitor.x - end.x, visitor.z - end.z) - (i === chosen ? PREFERS : 0);
  });
  const least = Math.min(...far);
  return Number.isFinite(least) ? far.indexOf(least) : -1;
}

const isTouching = ({ x, z }: Walker): boolean =>
  PEDESTAL.some((circle) => Math.hypot(x - circle.x, z - circle.z) < circle.radius + TOUCH.near);

/** Where he leans, tips and turns to while somebody pulls at this strip and `left` strips hold him. */
function poseFor(visitor: Walker, { root }: Grip, pull: number, left: number) {
  const { across, before } = seenFromHim({ x: visitor.x - root.x, z: visitor.z - root.z });
  const force = pull / (Math.hypot(across, before) || 1);
  return {
    lean: -(LEANS[left] ?? 0) * force * before,
    tilt: TILTS * force * across,
    turn: -TURNS * seenFromHim(root).across * force * before,
  };
}

/** One step. If he holds a strip, it is always the chosen one. */
export function step(card: Cardboard, visitor: Walker, isHeld: boolean): Cardboard {
  const steps = card.steps + 1;
  const chosen = isHeld ? card.chosen : choose(card, visitor);
  const grip = isHeld ? gripOf(card) : null;
  const pull = grip ? stretchOf(grip, visitor) : 0;
  const isNear = Math.hypot(visitor.x, visitor.z) < NOTICES;
  const strips = card.strips.map((strip, i) =>
    grip && i === chosen
      ? stretch(strip, visitor, pull)
      : hang(strip, i, visitor, isNear && i === chosen ? steps : 0),
  );

  const isTouched = isTouching(visitor);
  const isExciting = grip !== null || isTouched;
  const thrill =
    card.thrill + (Number(isExciting) - card.thrill) * (isExciting ? THRILLS.grows : THRILLS.fades);
  const now = { ...card, strips, chosen, pull, thrill, steps };
  if (strips.every(isOff)) return { ...now, fallen: Math.min(DONE, card.fallen + 1) };

  const goal = grip ? poseFor(visitor, grip, pull, holding(card)) : UPRIGHT;
  const away = isTouched ? Math.sign(seenFromHim(visitor).before) * TOUCH.leans : 0;
  const { at, speed } = swing(card.lean, goal.lean + away, ROCKS);
  return {
    ...now,
    lean: { at, speed: pull < 1 ? speed : speed - Math.sign(goal.lean) * JERK },
    tilt: swing(card.tilt, goal.tilt, ROCKS),
    turn: swing(card.turn, goal.turn, ROCKS),
  };
}

/** All strips come off at once. */
export const finish = (card: Cardboard): Cardboard =>
  card.fallen > 0
    ? card
    : {
        ...card,
        strips: card.strips.map((strip) => ({ ...strip, torn: PARTS })),
        chosen: -1,
        pull: 0,
        fallen: 1,
      };
