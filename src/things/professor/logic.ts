import { type Grip, stretchOf } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Circle, Walker } from '../../core/walk.ts';
import { BROOM, ENDS, PEDESTAL, seenFromHim } from './spots.ts';
import { hang, isOff, leashOf, PARTS, STRIPS, type Strip, stretch } from './strip.ts';

export interface Cardboard {
  readonly strips: readonly Strip[];
  /** The strip that the visitor can take or holds, -1 if all of them are gone. */
  readonly chosen: number;
  /** How far he stretches it right now, from 0 to 1. */
  readonly pull: number;
  /** One more with every bump, and with every strip that has come off. */
  readonly cracks: number;
  /** How far he rocks away from the camera, in radians. */
  readonly lean: number;
  readonly speed: number;
  /** For so many steps the visitor has been leaning against him. */
  readonly pushed: number;
  /** A new bump counts only after so many steps. */
  readonly rest: number;
  /** For so many steps he has been falling. 0 while he stands. */
  readonly fallen: number;
  readonly steps: number;
}

export const LAST_CRACK = 3;
/** He falls, the real professor leaps onto the pedestal, and when he has landed all is well. */
export const FALL_STEPS = 42;
export const LEAP = { from: 32, steps: 44 };
const DONE = LEAP.from + LEAP.steps;

/** The visitor touches a circle when his middle is so near to its border. */
const TOUCH = 0.42;
/** Slower than this he only brushes past. */
const HARD = 1.2;
const REST_STEPS = 24;
/** Who only leans against him gets the next crack after so many steps. */
const PUSH_STEPS = 80;
const KICK = 1.7;
const SPRING = 36;
const BRAKE = 2.4;
const PRESSURE = 5;
const CALM = 0.002;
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
  cracks: 0,
  lean: 0,
  speed: 0,
  pushed: 0,
  rest: 0,
  fallen: 0,
  steps: 0,
};

export const isRepaired = ({ fallen }: Cardboard): boolean => fallen >= DONE;

/** Only the last strip throws the visitor over when it comes off. */
export function gripOf({ strips, chosen, cracks }: Cardboard): Grip | null {
  const strip = strips[chosen];
  if (!strip || isOff(strip)) return null;
  return { ...leashOf(strip, chosen), isSoft: cracks < LAST_CRACK - 1 };
}

/** The nearest loose end. He does not change his mind for a few centimeters. */
function choose({ strips, chosen }: Cardboard, visitor: Walker): number {
  const far = strips.map((strip, i) => {
    const end = ENDS[i] ?? strip.end;
    if (isOff(strip)) return Number.POSITIVE_INFINITY;
    return Math.hypot(visitor.x - end.x, visitor.z - end.z) - (i === chosen ? PREFERS : 0);
  });
  const least = Math.min(...far);
  return Number.isFinite(least) ? far.indexOf(least) : -1;
}

/** Does he run against this circle, and not only past it? */
function pushes({ x, z, speedX, speedZ }: Walker, circle: Circle): boolean {
  const toX = circle.x - x;
  const toZ = circle.z - z;
  const far = Math.hypot(toX, toZ);
  if (far > circle.radius + TOUCH) return false;
  return far === 0 || (toX * speedX + toZ * speedZ) / far > HARD;
}

/** 1 when he comes from the front, -1 from behind. */
const sideOf = (visitor: Walker): number => (seenFromHim(visitor).before >= 0 ? 1 : -1);

/** He rocks like something light that stands on its edge. */
function rock(card: Cardboard, force: number): Cardboard {
  const { lean, speed } = card;
  if (force === 0 && Math.abs(lean) < CALM && Math.abs(speed) < CALM) {
    return lean === 0 && speed === 0 ? card : { ...card, lean: 0, speed: 0 };
  }
  const faster = speed + (force - lean * SPRING - speed * BRAKE) * STEP_SECONDS;
  return { ...card, speed: faster, lean: lean + faster * STEP_SECONDS };
}

/** He falls, and whatever still holds him comes off. */
const fall = (card: Cardboard): Cardboard => ({
  ...card,
  strips: card.strips.map((strip) => ({ ...strip, torn: PARTS })),
  chosen: -1,
  pull: 0,
  cracks: LAST_CRACK,
  fallen: 1,
});

function crack(card: Cardboard, side: number): Cardboard {
  const cracks = card.cracks + 1;
  const speed = card.speed + side * KICK;
  const cracked = { ...card, cracks, speed, pushed: 1, rest: REST_STEPS };
  return cracks === LAST_CRACK ? fall(cracked) : cracked;
}

/** He rocks, and every bump or every long push cracks him once more. */
function push(card: Cardboard, visitor: Walker): Cardboard {
  const isPushed = PEDESTAL.some((circle) => pushes(visitor, circle)) || pushes(visitor, BROOM);
  const side = sideOf(visitor);
  const rocked = rock(card, isPushed ? side * PRESSURE : 0);
  const rest = Math.max(0, card.rest - 1);
  if (!isPushed) {
    return card.pushed === 0 && card.rest === 0 ? rocked : { ...rocked, pushed: 0, rest };
  }
  const isBump = card.pushed === 0 && card.rest === 0;
  if (isBump || card.pushed >= PUSH_STEPS) return crack(rocked, side);
  return { ...rocked, pushed: card.pushed + 1, rest };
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
      : hang(strip, i, isNear && i === chosen ? steps : 0),
  );
  const now = { ...card, strips, chosen, pull, steps };
  if (card.fallen > 0) return { ...now, fallen: Math.min(DONE, card.fallen + 1) };
  if (!grip) return push(now, visitor);
  const side = sideOf(visitor);
  const isTorn = strips.some((strip, i) => i === chosen && isOff(strip));
  return isTorn ? crack(now, side) : rock(now, -side * pull * DRAGS);
}

/** He falls at once, whatever still holds him. */
export const finish = (card: Cardboard): Cardboard => (card.fallen > 0 ? card : fall(card));
