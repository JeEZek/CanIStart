import { STEP_SECONDS } from '../../core/steps.ts';
import type { Circle, Walker } from '../../core/walk.ts';
import { BROOM, PEDESTAL, TURN } from './spots.ts';

export interface Cardboard {
  /** One more with every bump. */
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

export const start: Cardboard = { cracks: 0, lean: 0, speed: 0, pushed: 0, rest: 0, fallen: 0 };

export const isRepaired = ({ fallen }: Cardboard): boolean => fallen >= DONE;

/** Does he run against this circle, and not only past it? */
function pushes({ x, z, speedX, speedZ }: Walker, circle: Circle): boolean {
  const toX = circle.x - x;
  const toZ = circle.z - z;
  const far = Math.hypot(toX, toZ);
  if (far > circle.radius + TOUCH) return false;
  return far === 0 || (toX * speedX + toZ * speedZ) / far > HARD;
}

/** 1 when he comes from the front, -1 from behind. */
const sideOf = ({ x, z }: Walker): number =>
  x * Math.sin(TURN) + z * Math.cos(TURN) >= 0 ? 1 : -1;

/** He rocks like something light that stands on its edge. */
function rock(card: Cardboard, force: number): Cardboard {
  const { lean, speed } = card;
  if (force === 0 && Math.abs(lean) < CALM && Math.abs(speed) < CALM) {
    return lean === 0 && speed === 0 ? card : { ...card, lean: 0, speed: 0 };
  }
  const faster = speed + (force - lean * SPRING - speed * BRAKE) * STEP_SECONDS;
  return { ...card, speed: faster, lean: lean + faster * STEP_SECONDS };
}

function crack(card: Cardboard, side: number): Cardboard {
  const cracks = card.cracks + 1;
  const isLast = cracks === LAST_CRACK;
  const speed = card.speed + side * KICK;
  return { ...card, cracks, speed, pushed: 1, rest: REST_STEPS, fallen: isLast ? 1 : 0 };
}

/** One step: he rocks, and every bump or every long push cracks him once more until he falls. */
export function step(card: Cardboard, visitor: Walker): Cardboard {
  if (card.fallen > 0) return isRepaired(card) ? card : { ...card, fallen: card.fallen + 1 };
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

/** He falls at once, without another bump. */
export const finish = (card: Cardboard): Cardboard =>
  card.fallen > 0 ? card : { ...card, cracks: LAST_CRACK, fallen: 1 };
