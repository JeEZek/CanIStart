import type { Grip } from '../../core/grab.ts';
import { NO_WISH } from '../../core/input.ts';
import type { Walker } from '../../core/walk.ts';
import { gripOn, type Haul, haulAt, slack } from './haul.ts';
import { PEDESTAL } from './places.ts';
import { STILL, type Swing, swing } from './swing.ts';
import { DONE } from './wayDown.ts';

/** The famous professor. He is a photo board that stands on a pedestal. */
export interface Cardboard {
  readonly haul: Haul;
  /** How far the board leans back, and how far it tips to its right. */
  readonly lean: Swing;
  readonly tilt: Swing;
  /** How excited the people around him are, from 0 to 1. */
  readonly thrill: number;
  /** For so many steps the board has been falling. 0 while it stands. */
  readonly fallen: number;
  readonly steps: number;
}

/** So soon the board follows from one lower corner to the other. */
const CORNERS = { pull: 160, brake: 18 };
/** Whoever is so near to the pedestal makes the people nervous. */
const NEAR = 0.42;
const THRILLS = { grows: 0.1, fades: 0.025 };

export const start: Cardboard = {
  haul: slack,
  lean: STILL,
  tilt: STILL,
  thrill: 0,
  fallen: 0,
  steps: 0,
};

export const isRepaired = ({ fallen }: Cardboard): boolean => fallen >= DONE;

/** Nobody holds the rope while the board falls. */
export const gripOf = ({ fallen, haul, lean }: Cardboard): Grip | null =>
  fallen > 0 ? null : gripOn(haul, lean.at);

const isTouching = ({ x, z }: Walker): boolean =>
  PEDESTAL.some((circle) => Math.hypot(x - circle.x, z - circle.z) < circle.radius + NEAR);

/** One step. `isHeld` says that he has the end of the rope in his hands. */
export function step(card: Cardboard, visitor: Walker, isHeld: boolean, wish = NO_WISH): Cardboard {
  const steps = card.steps + 1;
  if (card.fallen > 0) return { ...card, fallen: card.fallen + 1, steps };
  const { haul, lean, tilt, isTipping } = haulAt(card.haul, card.lean, visitor, isHeld, wish);
  const isExciting = haul.isHeld || isTouching(visitor);
  const change = isExciting ? THRILLS.grows : THRILLS.fades;
  return {
    ...card,
    haul,
    lean,
    tilt: swing(card.tilt, tilt, CORNERS),
    thrill: card.thrill + (Number(isExciting) - card.thrill) * change,
    fallen: Number(isTipping),
    steps,
  };
}

/** The board falls at once, wherever it is. */
export const finish = (card: Cardboard): Cardboard =>
  card.fallen > 0 ? card : { ...card, fallen: 1 };
