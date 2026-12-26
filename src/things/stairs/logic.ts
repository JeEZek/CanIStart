import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { clamp, touch } from './touch.ts';
import { wayToDoor } from './track.ts';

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
}

const FASTEST_ROLL = 5.5;
const ROLLS_ON = 0.95;
/** So near to the door, on the right wall already, they slide into place by themselves. */
const CATCHES = 1.3;
/** Metres in one step. */
const SLIDES = 0.05;
const NEARLY = 0.001;
const SPRING = { pull: 0.12, rest: 0.86, lean: 0.03 };

export const start: Stairs = { way: 0, moved: 0, speed: 0, lean: 0, swing: 0 };

export const isRepaired = ({ way }: Stairs): boolean => Math.abs(wayToDoor(way)) < NEARLY;

function sway({ lean, swing }: Stairs, speed: number) {
  const next = (swing + (-speed * SPRING.lean - lean) * SPRING.pull) * SPRING.rest;
  return { lean: lean + next, swing: next };
}

/** One step: the stairs roll on, his body pushes them, and near the door they slide into place. */
export function step(stairs: Stairs, visitor: Walker): Stairs {
  const left = wayToDoor(stairs.way);
  if (Math.abs(left) < CATCHES) {
    const moved = clamp(left, SLIDES);
    return { way: stairs.way + moved, moved, speed: 0, ...sway(stairs, 0) };
  }
  const rolled = stairs.way + stairs.speed * STEP_SECONDS;
  const push = touch(rolled, visitor);
  const way = rolled + push;
  const moved = way - stairs.way;
  const speed = push === 0 ? stairs.speed * ROLLS_ON : clamp(moved / STEP_SECONDS, FASTEST_ROLL);
  return { way, moved, speed, ...sway(stairs, speed) };
}

/** From wherever they are they stand at the door at once. */
export const finish = (stairs: Stairs): Stairs =>
  isRepaired(stairs) ? stairs : { ...start, way: stairs.way + wayToDoor(stairs.way) };
