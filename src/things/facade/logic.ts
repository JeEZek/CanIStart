import { closer } from '../../core/curves.ts';
import { type Grip, handsOf, type Point, stretchOf } from '../../core/grab.ts';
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
import { followAll, restAt, type Spring, type Springs, swing, swingAll } from './spring.ts';
import { isInside, isWall } from './walls.ts';

export interface Facade {
  /** So many folds are open. */
  readonly folds: number;
  /** Steps since the last one has sprung open. */
  readonly calm: number;
  /** How far behind the front the orange edge is. */
  readonly edge: Spring;
  /** The end of the orange loop that hangs on this edge. */
  readonly loop: Springs;
  /** From 0 to 1: with all his strength he works on the next fold. At 1 it springs open. */
  readonly effort: number;
  /** The edge has just jumped too far away from him, and the loop out of his hands. */
  readonly hasSlipped: boolean;
  /** The front is only a board: how far it leans back, in radians. */
  readonly lean: Spring;
  readonly isBumped: boolean;
  /** From 0 to 1: the family looks at him, because he has the loop in his hands. */
  readonly attention: number;
  /** A wall has jumped over him or closed around him. Until he is out there is none for him. */
  readonly isCaught: boolean;
  /** Steps since the house is whole. */
  readonly age: number;
  readonly steps: number;
}

/** The loop hangs on the post of the edge that is next to the camera, and sticks out to its side. */
export const POST = { x: HALF + 0.06, y: 0.95 };
const LOOP = { x: 0.5, y: 0.25, deep: 0.48 };
/** It is measured from the middle of the loop, so that nobody takes it through the front. */
const LEASH = { free: 0.6, most: 1.3 };
/** Whoever is farther away than this when the edge jumps, loses the loop. */
const SLIPS = 2;
/** So many steps he works on the first fold, and so many more on every next one. */
const WORKS = { first: 40, more: 12 };
/** So far a fold gives before it springs open: when he stretches the loop, and when he works on it. */
const GIVES = { first: 0.1, more: 0.25 };
const FOLD = (FULL - FOLDED) / FOLDS;
/** When Kirill does it, one fold after the other opens, always after so many steps. */
const RATTLES = 7;
const JUMPS = { pull: 240, brake: 13 };
/** When the walls are flat, the edge hits its end and comes back a little. */
const BOUNCES = 0.25;

/** The loop beckons for a moment, again and again. */
const BECKONS = { far: 0.16, haste: 0.2, rests: 0.03 };
const SNAPS = { pull: 190, brake: 6 };

/** Faster than this towards the front is a bump. A fold that springs open pushes the front away. */
const RUNS = 1;
const BUMP = 1.1;
const RECOIL = -0.5;
const SWAYS = { pull: 60, brake: 4 };
const LEANS = 0.05;
const LONG_AGO = 1000;

const depthOf = (folds: number): number => FOLDED + folds * FOLD;

/** A point of the loop when nobody pulls: 0 is at the post, 1 is its end. */
const alongLoop = (depth: number, part: number): Point => ({
  ...fromHouse({ x: POST.x + LOOP.x * part, deep: depth + LOOP.deep * part }),
  y: POST.y + LOOP.y * part,
});

const { x, y, z } = alongLoop(FOLDED, 1);
export const start: Facade = {
  folds: 0,
  calm: LONG_AGO,
  edge: restAt(FOLDED),
  loop: { x: restAt(x), y: restAt(y), z: restAt(z) },
  effort: 0,
  hasSlipped: false,
  lean: restAt(0),
  isBumped: false,
  attention: 0,
  isCaught: false,
  age: 0,
  steps: 0,
};

export const isRepaired = ({ age }: Facade): boolean => age > 0;

/** So many of the family have a roof over their heads. */
export function dryOf({ folds }: Facade): number {
  const wet = FAMILY.findIndex(({ deep }) => deep > depthOf(folds));
  return wet < 0 ? FAMILY.length : wet;
}

export function gripOf(facade: Facade): Grip | null {
  if (isRepaired(facade) || facade.hasSlipped) return null;
  const { folds, edge, loop } = facade;
  return {
    at: { x: loop.x.at, y: loop.y.at, z: loop.z.at },
    root: alongLoop(edge.at, 0.5),
    ...LEASH,
    isSoft: folds < FOLDS - 1,
  };
}

/** He runs into the front, not only past it. */
function bumps({ x, deep }: Spot, { speedX, speedZ }: Walker): boolean {
  const isClose = deep < 0 && deep > -0.75 && Math.abs(x) < HALF + 0.2;
  return isClose && -speedX * Math.sin(HOUSE.turn) - speedZ * Math.cos(HOUSE.turn) > RUNS;
}

/** It waves like a hand that says "come here", but it stays at its edge until he takes it. */
function beckon({ x, y, z }: Point, steps: number): Point {
  const { far, haste, rests } = BECKONS;
  const wave = Math.max(0, Math.sin(steps * rests)) * Math.sin(steps * haste) * far;
  return { x: x + wave, y: y - wave / 2, z };
}

/** The walls do not get any longer than flat. */
const stopped = ({ at, speed }: Spring): Spring =>
  at < FULL ? { at, speed } : { at: FULL, speed: -speed * BOUNCES };

/** One step: he stretches the loop until the next fold springs open, or he runs into the front. */
export function step(facade: Facade, visitor: Walker, isHeld: boolean): Facade {
  const { edge, lean, loop } = facade;
  const steps = facade.steps + 1;
  const him = toHouse(visitor);
  const grip = isHeld ? gripOf(facade) : null;
  const stretch = grip ? stretchOf(grip, visitor) : 0;
  const works = WORKS.first + WORKS.more * facade.folds;
  const effort = stretch < 1 ? 0 : facade.effort + 1 / works;
  const rattles = isRepaired(facade) && facade.folds < FOLDS && facade.age % RATTLES === 0;
  const opens = effort >= 1 || rattles;
  const folds = facade.folds + Number(opens);
  const isWhole = folds === FOLDS;
  const age = isRepaired(facade) || isWhole ? facade.age + 1 : 0;

  // The whole house stands still. Only the thin board that it was before can sway.
  const isBumped = !isWhole && bumps(him, visitor);
  const kick = (isBumped && !facade.isBumped ? BUMP : 0) + (opens ? RECOIL : 0);
  const gives = stretch * GIVES.first + (opens ? 0 : effort * GIVES.more);
  const next = stopped(swing(edge, depthOf(folds) + gives, JUMPS));
  const root = alongLoop(depthOf(folds), 0.5);
  return {
    folds,
    calm: opens ? 0 : facade.calm + 1,
    edge: next,
    loop: grip
      ? followAll(loop, handsOf(visitor, stretch))
      : swingAll(loop, beckon(alongLoop(edge.at, 1), steps), SNAPS),
    effort: opens ? 0 : effort,
    hasSlipped: opens && Math.hypot(visitor.x - root.x, visitor.z - root.z) > SLIPS,
    lean: swing({ ...lean, speed: lean.speed + kick }, stretch * LEANS, SWAYS),
    isBumped,
    attention: closer(facade.attention, Number(isHeld)),
    // Nobody gets into the whole house any more, so only its last fold can catch him.
    isCaught: isWhole
      ? (facade.isCaught || facade.folds < FOLDS) && isInside(him)
      : isWall(him, next.at),
    age,
    steps,
  };
}

/** All folds are free, and the house rattles open from where it is. */
export const finish = (facade: Facade): Facade =>
  isRepaired(facade) ? facade : { ...facade, age: 1 };
