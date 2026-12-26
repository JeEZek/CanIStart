import { closer } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';

/** A place in the house: `x` along the front, `deep` behind it. Before the front `deep` is below 0. */
interface Spot {
  readonly x: number;
  readonly deep: number;
}

export interface Facade {
  /** How far behind the front the orange edge is. */
  readonly depth: number;
  /** How far behind it wants to be. The edge follows, because it is heavy. */
  readonly goal: number;
  /** Where the visitor is who has the edge in his hands. */
  readonly hold: Spot | null;
  /** Somebody has pulled at it or run into it, so the stick has fallen. */
  readonly isTouched: boolean;
  /** So many of the family have had a roof over their heads. */
  readonly dry: number;
  /** The front is only a board: how far it leans back, in radians, and how fast. */
  readonly lean: number;
  readonly sway: number;
  readonly isBumped: boolean;
  /** He is in a side wall or at the table. One visit counts once. */
  readonly isInTheWay: boolean;
  /** From 0 to 1: walls and roof go up so that one sees who is inside. */
  readonly lift: number;
  /** Steps since the house is whole. */
  readonly age: number;
}

/** Where the middle of the front stands and how it is turned: one sees the front and what is behind it. */
export const HOUSE = { x: -1.5, z: 0.9, turn: -0.96 };
/** Half of the front. */
export const HALF = 1.8;
export const FOLDED = 0.5;
export const FULL = 4.2;
/** Pulled out so far, it opens by itself. */
export const SNAP = 3.4;
const FOLDS = 5;
const FOLD = (SNAP - FOLDED) / FOLDS;
/** The table with the family, from the one next to the front to the one at the back. */
export const TABLE: Spot = { x: 0, deep: 2.5 };
export const FAMILY: readonly Spot[] = [
  { x: -0.1, deep: 1.6 },
  { x: -0.85, deep: 2.7 },
  { x: 0.25, deep: 3.4 },
];

const REACH = 0.75;
const TABLE_REACH = 1.35;
/** The edge stays so far behind the back of the one who pulls. */
const ARM = 0.25;
const PULL = 2.4;
/** In one step it opens by no more than this, so that one sees the folds. */
const OPENS = 0.11;
/** It is elastic. Further away than this the edge slips out of his hands. */
const SLIPS = { ahead: 3, back: 0.4, aside: 3.3 };
const SLIDES_BACK = 0.5;
/** Faster than this towards the front is a bump. */
const RUNS = 1;
const BUMP = 0.9;
const SPRING = 60;
const DRAG = 4;
const LIFT_WAITS = 90;

const COS = Math.cos(HOUSE.turn);
const SIN = Math.sin(HOUSE.turn);

export const start: Facade = {
  depth: FOLDED,
  goal: FOLDED,
  hold: null,
  isTouched: false,
  dry: 0,
  lean: 0,
  sway: 0,
  isBumped: false,
  isInTheWay: false,
  lift: 0,
  age: 0,
};

export const isRepaired = (facade: Facade): boolean => facade.age > 0;

/** How many folds are pulled out. */
export const foldsOf = (depth: number): number => Math.floor((depth - FOLDED) / FOLD + 1e-6);

export function toHouse(x: number, z: number): Spot {
  const right = x - HOUSE.x;
  const near = z - HOUSE.z;
  return { x: right * COS - near * SIN, deep: -right * SIN - near * COS };
}

export const fromHouse = ({ x, deep }: Spot): { x: number; z: number } => ({
  x: HOUSE.x + x * COS - deep * SIN,
  z: HOUSE.z - x * SIN - deep * COS,
});

const asideOf = ({ x }: Spot) => Math.max(0, Math.abs(x) - HALF);

/** Whatever he touches sticks to him, until he is too far away from it. */
function holdOf(facade: Facade, him: Spot): Spot | null {
  const ahead = him.deep - facade.depth;
  const aside = asideOf(him);
  const isHeld = facade.hold
    ? ahead < SLIPS.ahead && ahead > -SLIPS.back && aside < SLIPS.aside
    : Math.hypot(ahead, aside) < REACH;
  return isHeld ? him : null;
}

/** Whoever touches it or stumbles over it shakes one fold loose. Without him it slides back to its last fold. */
function goalAfter({ goal }: Facade, hold: Spot | null, isShaken: boolean): number {
  if (isShaken) return Math.min(SNAP, goal + FOLD);
  if (hold) return Math.min(SNAP, Math.max(goal, hold.deep - ARM));
  const lastFold = FOLDED + foldsOf(goal) * FOLD;
  return Math.max(lastFold, goal - SLIDES_BACK * STEP_SECONDS);
}

/** He runs into the front, not only past it. */
function bumps(him: Spot, { speedX, speedZ }: Walker): boolean {
  const isClose = him.deep < 0 && him.deep > -REACH && asideOf(him) < 0.2;
  return isClose && -speedX * SIN - speedZ * COS > RUNS;
}

const isInside = ({ x, deep }: Spot, depth: number) =>
  Math.abs(x) < HALF + 0.15 && deep > 0 && deep < depth + 0.1;

/** One step: he runs into the front, or he pulls the house out until it opens by itself. */
export function step(facade: Facade, visitor: Walker): Facade {
  const him = toHouse(visitor.x, visitor.z);
  const isBumped = bumps(him, visitor);
  const isHit = isBumped && !facade.isBumped;
  const kick = isHit ? BUMP : 0;
  const sway = facade.sway + kick - (SPRING * facade.lean + DRAG * facade.sway) * STEP_SECONDS;
  const board = { lean: facade.lean + sway * STEP_SECONDS, sway, isBumped };

  if (isRepaired(facade)) {
    const isOpen = facade.age > LIFT_WAITS && isInside(him, FULL);
    const lift = closer(facade.lift, Number(isOpen));
    const depth = Math.min(facade.depth + OPENS, closer(facade.depth, FULL));
    return { ...facade, ...board, lift, depth, age: facade.age + 1 };
  }
  const hold = holdOf(facade, him);
  const isIn = !hold && isInside(him, facade.depth);
  const isAtTable = Math.hypot(him.x - TABLE.x, him.deep - TABLE.deep) < TABLE_REACH;
  const isInTheWay = !hold && (isAtTable || (isIn && Math.abs(him.x) > HALF - 0.3));
  const isGrabbed = hold !== null && !facade.hold;
  const isShaken = isHit || isGrabbed || (isInTheWay && !facade.isInTheWay);
  const goal = goalAfter(facade, hold, isShaken);
  const move = PULL * STEP_SECONDS;
  const depth = facade.depth + Math.min(move, Math.max(-move, goal - facade.depth));
  const isWhole = depth >= SNAP;
  const isUnderRoof = ({ deep }: Spot) => deep < depth;
  return {
    ...board,
    isInTheWay,
    depth,
    goal,
    hold: isWhole ? null : hold,
    isTouched: facade.isTouched || isShaken,
    dry: isWhole ? FAMILY.length : Math.max(facade.dry, FAMILY.filter(isUnderRoof).length),
    lift: closer(facade.lift, Number(isIn)),
    age: isWhole ? 1 : 0,
  };
}

/** All folds are free at once, and the house opens from where it is. */
export function finish(facade: Facade): Facade {
  if (isRepaired(facade)) return facade;
  return { ...facade, goal: SNAP, hold: null, isTouched: true, dry: FAMILY.length, age: 1 };
}
