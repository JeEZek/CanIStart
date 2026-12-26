import type { Wish } from './input.ts';
import type { Walker } from './walk.ts';

export interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** The orange part of a thing that somebody can take in his hands right now. */
export interface Grip {
  /** Where one takes it. */
  readonly at: Point;
  /** Where it is fastened. */
  readonly root: Point;
  /** So far from the root it reaches. */
  readonly free: number;
}

/** What the hands of the visitor do. */
export interface Grasp {
  /** The orange part that he looks at. */
  readonly goal: Point | null;
}

export const EMPTY_HANDS: Grasp = { goal: null };

/** So much farther than its free end he can still take it. */
const REACH = 0.9;
const TURNING = 0.22;

const farFrom = ({ root }: Grip, { x, z }: Walker): number => Math.hypot(x - root.x, z - root.z);

const isInReach = (grip: Grip, walker: Walker): boolean =>
  farFrom(grip, walker) < grip.free + REACH;

function turnTo(walker: Walker, x: number, z: number): Walker {
  const way = Math.atan2(x - walker.x, z - walker.z) - walker.turn;
  return { ...walker, turn: walker.turn + Math.atan2(Math.sin(way), Math.cos(way)) * TURNING };
}

/** What the hands do, and how he stands. */
interface Handled {
  readonly grasp: Grasp;
  readonly walker: Walker;
}

const isAsked = ({ right, ahead }: Wish): boolean => right !== 0 || ahead !== 0;

/** One step of his hands, before he walks. Whoever stands near something orange turns to it. */
export function handle(walker: Walker, wish: Wish, grip: Grip | null): Handled {
  if (!grip || !isInReach(grip, walker)) return { grasp: EMPTY_HANDS, walker };
  const { at } = grip;
  const looks = isAsked(wish) ? walker : turnTo(walker, at.x, at.z);
  return { grasp: { goal: at }, walker: looks };
}
