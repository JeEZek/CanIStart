import { arc, smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { clamp, touch } from './touch.ts';
import { wayToDoor } from './track.ts';

/** The hop into the place at the door. After it nothing moves any more. */
interface Hop {
  readonly from: number;
  readonly to: number;
  readonly high: number;
  readonly steps: number;
}

export interface Stairs {
  /** How far they have rolled along the walls. 0 is the middle of the blank wall. */
  readonly way: number;
  /** The part of it that they rolled in the last step. */
  readonly moved: number;
  /** Metres a second. */
  readonly speed: number;
  /** How far they lean, in radians. They swing like on a spring. */
  readonly lean: number;
  readonly swing: number;
  readonly hop: Hop | null;
}

const FASTEST_ROLL = 5.5;
const ROLLS_ON = 0.95;
/** So near to the door, on the right wall already, they jump into place by themselves. */
const CATCHES = 1.3;
const HOP_STEPS = 22;
const INTO_PLACE = 0.55;
/** Over the head of the visitor. */
const OVER_HIM = 1.5;
const SPRING = { pull: 0.12, rest: 0.86, lean: 0.03 };

export const start: Stairs = { way: 0, moved: 0, speed: 0, lean: 0, swing: 0, hop: null };

export const isRepaired = ({ hop }: Stairs): boolean => hop !== null && hop.steps >= HOP_STEPS;

function sway({ lean, swing }: Stairs, speed: number) {
  const next = (swing + (-speed * SPRING.lean - lean) * SPRING.pull) * SPRING.rest;
  return { lean: lean + next, swing: next };
}

/** How high they are in a hop, `later` steps after the last step. */
export function heightOf({ hop }: Stairs, later = 0): number {
  if (!hop) return 0;
  return hop.high * arc(Math.min(1, (hop.steps + later) / HOP_STEPS));
}

function hopOn(stairs: Stairs, hop: Hop): Stairs {
  const steps = hop.steps + 1;
  const way = hop.from + (hop.to - hop.from) * smooth(steps / HOP_STEPS);
  return {
    ...stairs,
    way,
    moved: way - stairs.way,
    speed: 0,
    ...sway(stairs, 0),
    hop: { ...hop, steps },
  };
}

/** The hop that begins now, if they are near enough to the door. */
function nextHop(way: number): Hop | null {
  const left = wayToDoor(way);
  if (Math.abs(left) >= CATCHES) return null;
  return { from: way, to: way + left, high: INTO_PLACE, steps: 0 };
}

/** Kirill does it himself: from wherever they are they hop to the door at once. */
export function finish(stairs: Stairs): Stairs {
  const { way, hop } = stairs;
  if (hop) return stairs;
  return { ...stairs, hop: { from: way, to: way + wayToDoor(way), high: OVER_HIM, steps: 0 } };
}

/** One step: the stairs roll on, his body pushes them, and near the door they click into place. */
export function step(stairs: Stairs, visitor: Walker): Stairs {
  if (stairs.hop) return hopOn(stairs, stairs.hop);
  const rolled = stairs.way + stairs.speed * STEP_SECONDS;
  const push = touch(rolled, visitor);
  const way = rolled + push;
  const moved = way - stairs.way;
  const speed = push === 0 ? stairs.speed * ROLLS_ON : clamp(moved / STEP_SECONDS, FASTEST_ROLL);
  return { way, moved, speed, ...sway(stairs, speed), hop: nextHop(way) };
}
