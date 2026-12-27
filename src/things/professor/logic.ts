import { type Grip, stretchOf } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { ENDS, isHidden, seenFromHim } from './spots.ts';
import { hang, isOff, leashOf, PARTS, STRIPS, type Strip, stretch } from './strip.ts';

export interface Cardboard {
  readonly strips: readonly Strip[];
  /** The strip that the visitor can take or holds, -1 if he reaches none. */
  readonly chosen: number;
  /** How far he stretches it right now, from 0 to 1. */
  readonly pull: number;
  /** How far he rocks away from the camera, in radians. */
  readonly lean: number;
  readonly speed: number;
  /** For so many steps he has been falling. 0 while he stands. */
  readonly fallen: number;
  readonly steps: number;
}

/** He falls, the real professor leaps onto the pedestal, and when he has landed all is well. */
export const FALL_STEPS = 42;
export const LEAP = { from: 32, steps: 44 };
const DONE = LEAP.from + LEAP.steps;

const SPRING = 36;
const BRAKE = 2.4;
/** Another strip must be so much nearer before he takes that one instead. */
const PREFERS = 0.2;
/** From here on a loose end beckons to him. */
const NOTICES = 5.5;
/** So hard he drags the cardboard to himself when he has stretched a strip as far as it goes. */
const DRAGS = 15;

export const start: Cardboard = {
  strips: STRIPS,
  chosen: 1,
  pull: 0,
  lean: 0,
  speed: 0,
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

/** 1 when he comes from the front, -1 from behind. */
const sideOf = (visitor: Walker): number => (seenFromHim(visitor).before >= 0 ? 1 : -1);

/** He rocks like something light that stands on its edge. */
function rock(card: Cardboard, force: number): Cardboard {
  const { lean } = card;
  const speed = card.speed + (force - lean * SPRING - card.speed * BRAKE) * STEP_SECONDS;
  return { ...card, speed, lean: lean + speed * STEP_SECONDS };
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
  const now = { ...card, strips, chosen, pull, steps };
  if (strips.every(isOff)) return { ...now, fallen: Math.min(DONE, card.fallen + 1) };
  return rock(now, -sideOf(visitor) * pull * DRAGS);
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
