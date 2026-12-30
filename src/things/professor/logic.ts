import type { Grip } from '../../core/grab.ts';
import { NO_WISH, type Wish } from '../../core/input.ts';
import type { Walker } from '../../core/walk.ts';
import { comeDown, letGo } from './comeDown.ts';
import type { Guest } from './guest.ts';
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
  /** In this step of the fall a head has come through the paper face. 0: it is still whole. */
  readonly burst: number;
  /** What the fall does with the visitor right now. */
  readonly guest: Guest | null;
  /** With this wish the visitor has pulled. As long as he keeps it, he does not want to run away. */
  readonly pulls: Wish | null;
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
  burst: 0,
  guest: null,
  pulls: null,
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
  if (card.fallen > 0) return comeDown(card, visitor, wish);
  const { haul, lean, tilt, isTipping } = haulAt(card.haul, card.lean, visitor, isHeld, wish);
  const isExciting = haul.isHeld || isTouching(visitor);
  const change = isExciting ? THRILLS.grows : THRILLS.fades;
  const now = {
    ...card,
    haul,
    lean,
    tilt: swing(card.tilt, tilt, CORNERS),
    thrill: card.thrill + (Number(isExciting) - card.thrill) * change,
    steps: card.steps + 1,
  };
  return isTipping ? letGo(now, visitor, wish) : now;
}

/** The board falls at once, wherever it is. */
export const finish = (card: Cardboard): Cardboard =>
  card.fallen > 0 ? card : { ...card, fallen: 1 };
