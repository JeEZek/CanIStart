import type { Act } from '../../core/act.ts';
import { smooth } from '../../core/curves.ts';
import { type Grip, handsOf, type Point } from '../../core/grab.ts';
import type { Wish } from '../../core/input.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { STILL, type Walker } from '../../core/walk.ts';
import { aheadOf, awayFrom, drop, isHidden, LIES, REST, reachAt } from './reach.ts';
import { type Swing, swing, wayTo } from './swing.ts';
import { HOLD_ON, WALK_BACK } from './texts.ts';
import { TIPS } from './wayDown.ts';

/** While the rope is tight the board and he hang on each other, and both of them go the same way. */
interface Tug {
  /** Away from the shoulder of the board, 1 long. */
  readonly awayX: number;
  readonly awayZ: number;
  /** So much of the way to the point where the board tips over he has won, from 0 to 1. */
  readonly won: number;
  /** Where the board is in its swinging, in radians. */
  readonly swings: number;
  readonly steps: number;
  /** So much farther away he stood when the rope got tight. */
  readonly beside: number;
  readonly act: Act;
}

/** The rope that is tied to the board, and whoever holds its end. */
export interface Haul {
  /** Where the end of the rope lies, or where his hands are. */
  readonly end: Point;
  readonly isHeld: boolean;
  readonly tug: Tug | null;
  /** The visitor one step ago and now. The rope is drawn into his hands. */
  readonly before: Walker;
  readonly now: Walker;
  /** How far he leans back, from 0 to 1. */
  readonly part: number;
}

/** So near he takes the end, and from here he goes there himself. */
const TAKES = 0.75;
const NOTICES = 3.6;
/** He pulls for so many steps, and at first the board does not want to. Without pulling it comes back in every step so far. */
const PULLS = { steps: 128, wakes: 22, back: 1 / 40 };
/** The farther it leans the heavier it swings: so far, and so many steps each time. */
const SWAYS = { far: 0.22, steps: 34, more: 16 };
/** With every other swing it stands on its other corner. */
const CORNERS = 0.055;
/** So shortly before it tips over its own weight takes over. In radians. */
const LAST = 0.03;
/** His shoes slip so far in every step. */
const SLIPS = 0.85 * STEP_SECONDS;
const LEANS = { rests: 0.35, first: 0.62, more: 0.38, heaves: 0.16, haste: 0.14 };
/** Less than this is no wish to go anywhere. */
export const WANTS = 0.3;
/** Farther away than this from where he was put, the story has taken him away. */
const ELSEWHERE = 0.5;
/** Nobody holds the board any more: it swings back and bumps against its place. So much of its speed is left then. */
const ROCKS = { pull: 13, brake: 2.4 };
const BUMPS = -0.25;

export const slack: Haul = {
  end: LIES,
  isHeld: false,
  tug: null,
  before: STILL,
  now: STILL,
  part: 0,
};

/** Is he still where the board has put him one step ago? */
export const isThere = ({ walker }: Act, { x, z }: Walker): boolean =>
  Math.hypot(walker.x - x, walker.z - z) < ELSEWHERE;

/** What he can take right now, or how long the rope in his hands is. */
export function gripOn({ end, isHeld, now }: Haul, lean: number): Grip {
  const { far, front } = awayFrom(now);
  const grip = (free: number, more: number): Grip => ({
    at: end,
    root: REST,
    free,
    most: free + more,
    isSoft: true,
    whenHeld: WALK_BACK,
  });
  if (isHeld) return grip(reachAt(lean, front) + aheadOf(0), 0.5);
  const way = Math.hypot(now.x - end.x, now.z - end.z);
  // He has to go to its end. Nobody takes it out of the middle.
  if (way < TAKES) return grip(far, 1);
  return grip(way < NOTICES && !isHidden(now, end) ? far - 1 : -10, 1);
}

function swingBack(lean: Swing): Swing {
  const { at, speed } = swing(lean, 0, ROCKS);
  return at > 0 ? { at: 0, speed: Math.abs(speed) < 0.05 ? 0 : speed * BUMPS } : { at, speed };
}

/** One step in which the board and he pull at each other. `out` says how much he wants to get away, from 0 to 1. */
function heave(tug: Tug, visitor: Walker, part: number, out: number) {
  const { awayX, awayZ } = tug;
  const steps = tug.steps + 1;
  const isPulling = out > WANTS;
  const gains = (Math.min(1, out) * smooth(steps / PULLS.wakes)) / PULLS.steps;
  const won = Math.max(0, tug.won + (isPulling ? gains : -PULLS.back));
  const swings = tug.swings + (Math.PI * 2) / (SWAYS.steps + SWAYS.more * won);
  const lean = -TIPS * Math.max(0, won * (1 + SWAYS.far * Math.sin(swings)));
  const goal = isPulling
    ? LEANS.first + LEANS.more * won + LEANS.heaves * Math.cos(swings) * won
    : LEANS.rests;
  const leans = part + (Math.min(1, goal) - part) * LEANS.haste;
  const left = tug.beside * 0.88;
  const far = reachAt(lean, awayFrom(visitor).front) + aheadOf(leans) + left;
  const x = REST.x + awayX * far;
  const z = REST.z + awayZ * far;
  const slips = Math.hypot(x - visitor.x, z - visitor.z) + (isPulling ? SLIPS : 0);
  const walker: Walker = {
    x,
    y: Math.max(0, visitor.y - 0.1),
    z,
    turn: visitor.turn + wayTo(visitor.turn, Math.atan2(-awayX, -awayZ)) * 0.25,
    speedX: 0,
    speedZ: 0,
    rise: 0,
    way: visitor.way + slips,
  };
  const act: Act = { deed: 'tugs', walker, part: leans, ...(isPulling ? {} : { hint: HOLD_ON }) };
  return { tug: { ...tug, won, swings, steps, beside: left, act }, lean, leans };
}

/** The rope has just got tight, and he wants to go on: now they pull at each other. */
function tighten(visitor: Walker, lean: number, part: number, out: number): Tug | null {
  const { far, awayX, awayZ, front } = awayFrom(visitor);
  const beside = far - reachAt(lean, front) - aheadOf(part);
  if (beside < -0.02 || out <= WANTS) return null;
  const won = Math.max(0, -lean / TIPS);
  const act: Act = { deed: 'tugs', walker: visitor, part };
  return { awayX, awayZ, won, swings: 0, steps: 0, beside, act };
}

interface Hauled {
  readonly haul: Haul;
  readonly lean: Swing;
  /** How far it tips over one of its lower corners. */
  readonly tilt: number;
  /** The board stands on its edge now, and nobody can hold it any more. */
  readonly isTipping: boolean;
}

/** One step of the rope while the board still stands. */
export function haulAt(
  last: Haul,
  lean: Swing,
  visitor: Walker,
  isHeld: boolean,
  wish: Wish,
): Hauled {
  const now = { before: last.now, now: visitor };
  const rests = { lean: swingBack(lean), tilt: 0, isTipping: false };
  const pulling = last.tug && isThere(last.tug.act, visitor) ? last.tug : null;
  if (!isHeld && !(pulling && wish.grabs))
    return { ...rests, haul: { ...now, end: drop(last.end), isHeld: false, tug: null, part: 0 } };

  const { part } = last;
  const { awayX, awayZ } = awayFrom(visitor);
  const out = wish.right * awayX - wish.ahead * awayZ;
  const held = { ...now, end: handsOf(visitor, part), isHeld: true };
  const tug = pulling ?? tighten(visitor, lean.at, part, out);
  const isOver = tug !== null && tug.won <= 0 && tug.steps > 0 && out <= WANTS;
  if (!tug || isOver) return { ...rests, haul: { ...held, tug: null, part: part * 0.85 } };

  const next = heave(tug, visitor, part, out);
  const isTipping = next.lean <= LAST - TIPS;
  return {
    haul: { ...held, tug: isTipping ? null : next.tug, part: next.leans },
    lean: { at: next.lean, speed: (next.lean - lean.at) / STEP_SECONDS },
    tilt: CORNERS * next.tug.won * Math.sin(next.tug.swings / 2),
    isTipping,
  };
}

/** The board comes down. He still has the rope in his hands for a moment, and it hangs through. */
export function loosen(last: Haul, visitor: Walker, fallen: number): Haul {
  const isHeld = last.isHeld && fallen < 12;
  return {
    before: last.now,
    now: visitor,
    end: isHeld ? handsOf(visitor, last.part) : drop(last.end),
    isHeld,
    tug: null,
    part: last.part * 0.9,
  };
}
