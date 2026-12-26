import type { Circle, Walker } from '../../core/walk.ts';
import { PEDESTAL } from './spots.ts';

export interface Cardboard {
  /** One more with every bump. */
  readonly cracks: number;
  /** The visitor leans against him. One bump counts once. */
  readonly isPushed: boolean;
  /** A new bump counts only after so many steps. */
  readonly rest: number;
  /** For so many steps he has been falling. 0 while he stands. */
  readonly fallen: number;
}

export const LAST_CRACK = 3;
export const FALL_STEPS = 42;

/** The visitor touches a circle when his middle is so near to its border. */
const TOUCH = 0.42;
/** Slower than this he only brushes past. */
const HARD = 1.2;
const REST_STEPS = 24;

export const start: Cardboard = { cracks: 0, isPushed: false, rest: 0, fallen: 0 };

export const isRepaired = ({ fallen }: Cardboard): boolean => fallen >= FALL_STEPS;

/** Does he run against this circle, and not only past it? */
function pushes({ x, z, speedX, speedZ }: Walker, circle: Circle): boolean {
  const toX = circle.x - x;
  const toZ = circle.z - z;
  const far = Math.hypot(toX, toZ);
  if (far > circle.radius + TOUCH) return false;
  return far === 0 || (toX * speedX + toZ * speedZ) / far > HARD;
}

function crack(card: Cardboard): Cardboard {
  const cracks = card.cracks + 1;
  const isLast = cracks === LAST_CRACK;
  return { ...card, cracks, isPushed: true, rest: REST_STEPS, fallen: isLast ? 1 : 0 };
}

/** One step: every bump cracks him once more until he falls. */
export function step(card: Cardboard, visitor: Walker): Cardboard {
  if (card.fallen > 0) return isRepaired(card) ? card : { ...card, fallen: card.fallen + 1 };
  const isPushed = PEDESTAL.some((circle) => pushes(visitor, circle));
  if (isPushed && !card.isPushed && card.rest === 0) return crack(card);
  if (isPushed === card.isPushed && card.rest === 0) return card;
  return { ...card, isPushed, rest: Math.max(0, card.rest - 1) };
}

/** He falls at once, without another bump. */
export const finish = (card: Cardboard): Cardboard =>
  card.fallen > 0 ? card : { ...card, cracks: LAST_CRACK, fallen: 1 };
