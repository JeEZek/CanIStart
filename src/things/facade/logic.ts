import { closer } from '../../core/curves.ts';
import { type Grip, handsOf, type Point, stretchOf } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import {
  FAMILY,
  FOLDED,
  FOLDS,
  FULL,
  fromHouse,
  HALF,
  HOUSE,
  type Spot,
  toHouse,
} from './frame.ts';

export interface Facade {
  /** So many folds are open. */
  readonly folds: number;
  /** How far behind the front the orange edge is. */
  readonly depth: number;
  /** The hands of the visitor who holds the orange strap at this edge. */
  readonly hold: Point | null;
  /** From 0 to 1: with all his strength he works on the next fold. At 1 it springs open. */
  readonly effort: number;
  /** The edge has just jumped too far away from him, and the strap out of his hands. */
  readonly hasSlipped: boolean;
  /** So many of the family have had a roof over their heads. */
  readonly dry: number;
  /** The front is only a board: how far it leans back, in radians, and how fast. */
  readonly lean: number;
  readonly sway: number;
  readonly isBumped: boolean;
  /** From 0 to 1: walls and roof go up so that one sees who is inside. */
  readonly lift: number;
  /** Steps since the house is whole. */
  readonly age: number;
}

/** The strap hangs on the post of the edge that is next to the camera, and sticks out to its side. */
export const POST = { x: HALF + 0.06, y: 0.95 };
const STRAP = { x: 0.5, y: 0.25, deep: 0.48 };
/** It is measured from the middle of the strap, so that nobody takes it through the front. */
const LEASH = { free: 0.6, most: 1.5 };
/** Whoever is farther away than this when the edge jumps, loses the strap. */
const SLIPS = 2.2;
/** So many steps he works on the first fold, and so many more on every next one. */
const WORKS = { first: 36, more: 14 };
/** So far a fold gives before it springs open: when he stretches the strap, and when he works on it. */
const GIVES = { first: 0.1, more: 0.25 };
const FOLD = (FULL - FOLDED) / FOLDS;

const REACH = 0.75;
/** Faster than this towards the front is a bump. */
const RUNS = 1;
const BUMP = 0.9;
const SPRING = 60;
const DRAG = 4;
const LIFT_WAITS = 90;

export const start: Facade = {
  folds: 0,
  depth: FOLDED,
  hold: null,
  effort: 0,
  hasSlipped: false,
  dry: 0,
  lean: 0,
  sway: 0,
  isBumped: false,
  lift: 0,
  age: 0,
};

export const isRepaired = (facade: Facade): boolean => facade.age > 0;

const depthOf = (folds: number): number => FOLDED + folds * FOLD;

/** A point of the strap when nobody pulls: 0 is at the post, 1 is its end. */
export const alongStrap = (depth: number, part: number): Point => ({
  ...fromHouse({ x: POST.x + STRAP.x * part, deep: depth + STRAP.deep * part }),
  y: POST.y + STRAP.y * part,
});

export function gripOf(facade: Facade): Grip | null {
  if (isRepaired(facade) || facade.hasSlipped) return null;
  const { folds, depth } = facade;
  return {
    at: alongStrap(depth, 1),
    root: alongStrap(depth, 0.5),
    ...LEASH,
    isSoft: folds < FOLDS - 1,
  };
}

const asideOf = ({ x }: Spot) => Math.max(0, Math.abs(x) - HALF);

/** He runs into the front, not only past it. */
function bumps(him: Spot, { speedX, speedZ }: Walker): boolean {
  const isClose = him.deep < 0 && him.deep > -REACH && asideOf(him) < 0.2;
  return isClose && -speedX * Math.sin(HOUSE.turn) - speedZ * Math.cos(HOUSE.turn) > RUNS;
}

const isInside = ({ x, deep }: Spot, depth: number) =>
  Math.abs(x) < HALF + 0.15 && deep > 0 && deep < depth + 0.1;

/** One step: he pulls at the strap until the next fold springs open, or he runs into the front. */
export function step(facade: Facade, visitor: Walker, isHeld: boolean): Facade {
  const him = toHouse(visitor);
  const grip = isHeld ? gripOf(facade) : null;
  const stretch = grip ? stretchOf(grip, visitor) : 0;
  const works = WORKS.first + WORKS.more * facade.folds;
  const effort = stretch < 1 ? 0 : facade.effort + 1 / works;
  const opens = effort >= 1;
  const folds = facade.folds + Number(opens);
  const age = isRepaired(facade) || folds === FOLDS ? facade.age + 1 : 0;

  const isBumped = bumps(him, visitor);
  const kick = isBumped && !facade.isBumped ? BUMP : 0;
  const sway = facade.sway + kick - (SPRING * facade.lean + DRAG * facade.sway) * STEP_SECONDS;
  const gives = stretch * GIVES.first + (opens ? 0 : effort * GIVES.more);
  const root = alongStrap(depthOf(folds), 0.5);
  return {
    folds,
    depth: closer(facade.depth, depthOf(folds) + gives),
    hold: grip ? handsOf(visitor, stretch) : null,
    effort: opens ? 0 : effort,
    hasSlipped: opens && Math.hypot(visitor.x - root.x, visitor.z - root.z) > SLIPS,
    dry: FAMILY.filter(({ deep }) => deep <= depthOf(folds)).length,
    lean: facade.lean + sway * STEP_SECONDS,
    sway,
    isBumped,
    lift: closer(facade.lift, Number(age > LIFT_WAITS && isInside(him, FULL))),
    age,
  };
}

/** All folds are free at once, and the house opens from where it is. */
export function finish(facade: Facade): Facade {
  if (isRepaired(facade)) return facade;
  return { ...facade, folds: FOLDS, hold: null, age: 1 };
}
