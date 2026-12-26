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
  /** So many of the family have had a roof over their heads. */
  readonly dry: number;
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
/** The edge stays so far behind the back of the one who pulls. */
const ARM = 0.25;
const PULL = 2.4;
/** In one step it opens by no more than this, so that one sees the folds. */
const OPENS = 0.11;
/** It is elastic. Further away than this the edge slips out of his hands. */
const SLIPS = { ahead: 3, back: 0.4, aside: 3.3 };
const SLIDES_BACK = 0.5;

const COS = Math.cos(HOUSE.turn);
const SIN = Math.sin(HOUSE.turn);

export const start: Facade = { depth: FOLDED, goal: FOLDED, hold: null, dry: 0, age: 0 };

export const isRepaired = (facade: Facade): boolean => facade.age > 0;

/** How many folds are pulled out. */
export const foldsOf = (depth: number): number => Math.floor((depth - FOLDED) / FOLD + 1e-6);

function toHouse(x: number, z: number): Spot {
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

/** The edge follows him. Without him it slides back to its last fold. */
function goalAfter({ goal }: Facade, hold: Spot | null): number {
  if (hold) return Math.min(SNAP, Math.max(goal, hold.deep - ARM));
  const lastFold = FOLDED + foldsOf(goal) * FOLD;
  return Math.max(lastFold, goal - SLIDES_BACK * STEP_SECONDS);
}

/** One step: he pulls the house out until it opens by itself. */
export function step(facade: Facade, visitor: Walker): Facade {
  if (isRepaired(facade)) {
    const depth = Math.min(facade.depth + OPENS, closer(facade.depth, FULL));
    return { ...facade, depth, age: facade.age + 1 };
  }
  const hold = holdOf(facade, toHouse(visitor.x, visitor.z));
  const goal = goalAfter(facade, hold);
  const move = PULL * STEP_SECONDS;
  const depth = facade.depth + Math.min(move, Math.max(-move, goal - facade.depth));
  const isWhole = depth >= SNAP;
  const isUnderRoof = ({ deep }: Spot) => deep < depth;
  return {
    depth,
    goal,
    hold: isWhole ? null : hold,
    dry: isWhole ? FAMILY.length : Math.max(facade.dry, FAMILY.filter(isUnderRoof).length),
    age: isWhole ? 1 : 0,
  };
}

/** All folds are free at once, and the house opens from where it is. */
export function finish(facade: Facade): Facade {
  if (isRepaired(facade)) return facade;
  return { ...facade, goal: SNAP, hold: null, dry: FAMILY.length, age: 1 };
}
