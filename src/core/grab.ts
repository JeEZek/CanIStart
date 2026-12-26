import type { Wish } from './input.ts';
import { STEP_SECONDS } from './steps.ts';
import { RUN_SPEED, type Walker } from './walk.ts';

export interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** The orange part of a thing that somebody can take in his hands right now. */
export interface Grip {
  /** Where one takes it. */
  readonly at: Point;
  /** Where it is fastened. From there it pulls him back. */
  readonly root: Point;
  /** So far from the root he can stand without stretching it, and so far it stretches at most. */
  readonly free: number;
  readonly most: number;
}

/** What the hands of the visitor do. */
export interface Grasp {
  /** The orange part that he looks at or holds. */
  readonly goal: Point | null;
  readonly isHolding: boolean;
  /** How far he has stretched it, from 0 to 1. */
  readonly stretch: number;
  /** How far his feet have run, also on the spot. */
  readonly slipped: number;
}

export const EMPTY_HANDS: Grasp = { goal: null, isHolding: false, stretch: 0, slipped: 0 };

/** So much farther than its free end he can still take it. */
const REACH = 0.9;
/** What is left of his speed when it starts to stretch, and shortly before it comes off. */
const EFFORT = { first: 0.62, last: 0.17 };
/** So fast it pulls him back when he does not run, in parts of his full speed. */
const PULLS_BACK = 0.5;
const TURNING = 0.22;
/** Where his hands are when he holds something, seen from his feet. The more he leans back, the nearer they are. */
const HANDS = { ahead: 0.25, leans: 0.1, high: 0.63 };

const farFrom = ({ root }: Grip, { x, z }: Walker): number => Math.hypot(x - root.x, z - root.z);

export const isInReach = (grip: Grip, walker: Walker): boolean =>
  farFrom(grip, walker) < grip.free + REACH;

export const stretchOf = (grip: Grip, walker: Walker): number =>
  Math.min(1, Math.max(0, (farFrom(grip, walker) - grip.free) / (grip.most - grip.free)));

export function handsOf({ x, y, z, turn }: Walker, stretch: number): Point {
  const ahead = HANDS.ahead - HANDS.leans * stretch;
  return { x: x + Math.sin(turn) * ahead, y: y + HANDS.high, z: z + Math.cos(turn) * ahead };
}

function turnTo(walker: Walker, x: number, z: number): Walker {
  const way = Math.atan2(x - walker.x, z - walker.z) - walker.turn;
  return { ...walker, turn: walker.turn + Math.atan2(Math.sin(way), Math.cos(way)) * TURNING };
}

/** The farther it is stretched, the slower he gets away from its root, and the harder it pulls him back. */
function strain(wish: Wish, stretch: number, awayX: number, awayZ: number): Wish {
  const out = wish.right * awayX - wish.ahead * awayZ;
  const left = EFFORT.first + (EFFORT.last - EFFORT.first) * stretch;
  const wanted = Math.max(0, out) * left;
  const pulled = (1 - Math.min(1, Math.max(0, out))) * stretch * PULLS_BACK;
  const change = wanted - pulled - out;
  return {
    right: wish.right + awayX * change,
    ahead: wish.ahead - awayZ * change,
    jump: false,
  };
}

/** What the hands do, how he stands, and what is left of his wish. */
interface Handled {
  readonly grasp: Grasp;
  readonly walker: Walker;
  readonly wish: Wish;
}

const isAsked = ({ right, ahead }: Wish): boolean => right !== 0 || ahead !== 0;

/**
 * One step of his hands, before he walks. While he holds something, `grip` is that part and nothing else.
 * If it is not there any more, it has come off.
 */
export function handle(grasp: Grasp, walker: Walker, wish: Wish, grip: Grip | null): Handled {
  if (!grip) return { grasp: EMPTY_HANDS, walker, wish };
  const { at, root } = grip;
  if (!grasp.isHolding && !isInReach(grip, walker)) return { grasp: EMPTY_HANDS, walker, wish };
  const far = Math.max(0.01, farFrom(grip, walker));
  const awayX = (walker.x - root.x) / far;
  const awayZ = (walker.z - root.z) / far;
  const stretch = stretchOf(grip, walker);
  if (!wish.grabs) {
    const looks = isAsked(wish) ? walker : turnTo(walker, at.x, at.z);
    return { grasp: { ...EMPTY_HANDS, goal: at }, walker: looks, wish };
  }
  const slipped = grasp.slipped + Math.hypot(wish.right, wish.ahead) * RUN_SPEED * STEP_SECONDS;
  return {
    grasp: { goal: handsOf(walker, stretch), isHolding: true, stretch, slipped },
    walker: turnTo(walker, root.x, root.z),
    wish: strain(wish, stretch, awayX, awayZ),
  };
}
