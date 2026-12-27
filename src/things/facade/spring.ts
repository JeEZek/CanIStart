import type { Point } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';

/** Something that swings around its place and calms down there. */
export interface Spring {
  readonly at: number;
  readonly speed: number;
}

interface Feel {
  /** How hard it wants to its place, and how soon it calms down. */
  readonly pull: number;
  readonly brake: number;
}

export const restAt = (at: number): Spring => ({ at, speed: 0 });

/** One step closer to its place, or past it. */
export function swing({ at, speed }: Spring, to: number, { pull, brake }: Feel): Spring {
  const next = speed + ((to - at) * pull - speed * brake) * STEP_SECONDS;
  return { at: at + next * STEP_SECONDS, speed: next };
}

/** The same in all three directions. */
export type Springs = Readonly<Record<keyof Point, Spring>>;

export const swingAll = ({ x, y, z }: Springs, to: Point, feel: Feel): Springs => ({
  x: swing(x, to.x, feel),
  y: swing(y, to.y, feel),
  z: swing(z, to.z, feel),
});

/** The hands close softly, so in the first moment it is not there yet. */
const CATCHES = 0.35;
const follow = ({ at }: Spring, to: number): Spring => restAt(at + (to - at) * CATCHES);

/** Somebody holds it, so it goes where his hands go. */
export const followAll = ({ x, y, z }: Springs, to: Point): Springs => ({
  x: follow(x, to.x),
  y: follow(y, to.y),
  z: follow(z, to.z),
});
