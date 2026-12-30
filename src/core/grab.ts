import { NO_WISH, type Wish } from './input.ts';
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
  /** When it is gone, he only has empty hands. Otherwise it has come off, and that throws him over. */
  readonly isSoft?: boolean;
  /** What the hint beside it says that space does. Without it: hold to grab. */
  readonly hint?: string;
  /** What the hint says to whoever holds it. Without it: run away, and then pull. */
  readonly whenHeld?: string;
}

/** What the hands of the visitor do. */
export interface Grasp {
  /** The orange part that he looks at or holds. */
  readonly goal: Point | null;
  readonly isHolding: boolean;
  /** He stays on his feet when it is gone. */
  readonly isSoft: boolean;
  /** How far he has stretched it, from 0 to 1. */
  readonly stretch: number;
  /** How far his feet have run, also on the spot. */
  readonly slipped: number;
  /** So many steps ago it came off and threw him over. 0: he is on his feet. */
  readonly fallen: number;
  /** Away from the root, 1 long. */
  readonly awayX: number;
  readonly awayZ: number;
}

export const EMPTY_HANDS: Grasp = {
  goal: null,
  isHolding: false,
  isSoft: false,
  stretch: 0,
  slipped: 0,
  fallen: 0,
  awayX: 0,
  awayZ: 1,
};

/** So much farther than its free end he can still take it. */
const REACH = 0.9;
/** From here he runs to it himself as soon as somebody wants to take it. */
const WAY = 3.6;
/** So fast he still gets on when it starts to stretch, and shortly before it comes off. */
const EFFORT = { first: 2.36 / RUN_SPEED, last: 0.65 / RUN_SPEED };
/** So fast it pulls him back when he does not run. */
const PULLS_BACK = 1.9 / RUN_SPEED;
const TURNING = 0.22;
/** It throws him back so fast and so high. */
const THROW = { away: 6.2, up: 3.1 };
/** So long he sits in the grass, in steps. After the first number he gets up as soon as he wants to run. */
const SITS = { least: 46, most: 80 };
/** Where his hands are when he holds something, seen from his feet. The more he leans back, the nearer they are. */
const HANDS = { ahead: 0.25, leans: 0.1, high: 0.63 };

const farFrom = ({ root }: Grip, { x, z }: Walker): number => Math.hypot(x - root.x, z - root.z);

const isInReach = (grip: Grip, walker: Walker): boolean =>
  farFrom(grip, walker) < grip.free + REACH;

/** Near enough to notice it. Then space does not jump any more, he goes there and takes it. */
export const isNear = (grip: Grip, walker: Walker): boolean =>
  farFrom(grip, walker) < grip.free + WAY;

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

/** It has come off: he flies over backwards. */
function fallOver(grasp: Grasp, walker: Walker): Handled {
  const { awayX, awayZ } = grasp;
  const thrown = {
    ...walker,
    speedX: awayX * THROW.away,
    speedZ: awayZ * THROW.away,
    rise: THROW.up,
  };
  return { grasp: { ...EMPTY_HANDS, awayX, awayZ, fallen: 1 }, walker: thrown, wish: NO_WISH };
}

function sit(grasp: Grasp, walker: Walker, wish: Wish): Handled {
  const { fallen } = grasp;
  const isUp = fallen >= SITS.most || (fallen >= SITS.least && isAsked(wish));
  return { grasp: isUp ? EMPTY_HANDS : { ...grasp, fallen: fallen + 1 }, walker, wish: NO_WISH };
}

/**
 * One step of his hands, before he walks. While he holds something, `grip` is that part and nothing else.
 * If it is not there any more, it has come off.
 */
export function handle(grasp: Grasp, walker: Walker, wish: Wish, grip: Grip | null): Handled {
  if (grasp.fallen > 0) return sit(grasp, walker, wish);
  if (!grip)
    return grasp.isHolding && !grasp.isSoft
      ? fallOver(grasp, walker)
      : { grasp: EMPTY_HANDS, walker, wish };
  const { at, root } = grip;
  if (!grasp.isHolding && !isInReach(grip, walker)) {
    const isWanted = wish.grabs === 'far' || (wish.grabs === 'near' && isNear(grip, walker));
    if (!isWanted) return { grasp: EMPTY_HANDS, walker, wish };
    // It is still too far away for his hands, so he runs there first.
    const way = Math.hypot(at.x - walker.x, at.z - walker.z);
    const there = { right: (at.x - walker.x) / way, ahead: (walker.z - at.z) / way, jump: false };
    return { grasp: EMPTY_HANDS, walker, wish: there };
  }
  const far = Math.max(0.01, farFrom(grip, walker));
  const awayX = (walker.x - root.x) / far;
  const awayZ = (walker.z - root.z) / far;
  const stretch = stretchOf(grip, walker);
  // Whoever pulls himself up over an edge has no hand free.
  if (!wish.grabs || walker.climb) {
    const looks = isAsked(wish) ? walker : turnTo(walker, at.x, at.z);
    const grasped = { ...EMPTY_HANDS, goal: at, awayX, awayZ };
    return { grasp: grasped, walker: looks, wish: { ...wish, jump: false } };
  }
  const slipped = grasp.slipped + Math.hypot(wish.right, wish.ahead) * RUN_SPEED * STEP_SECONDS;
  return {
    grasp: {
      goal: handsOf(walker, stretch),
      isHolding: true,
      isSoft: grip.isSoft === true,
      stretch,
      slipped,
      fallen: 0,
      awayX,
      awayZ,
    },
    walker: turnTo(walker, root.x, root.z),
    wish: strain(wish, stretch, awayX, awayZ),
  };
}
