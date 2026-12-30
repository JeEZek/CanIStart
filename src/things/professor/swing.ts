import { STEP_SECONDS } from '../../core/steps.ts';

/** How far something leans, and how fast that changes. In radians. */
export interface Swing {
  readonly at: number;
  readonly speed: number;
}

export const STILL: Swing = { at: 0, speed: 0 };

interface Feel {
  /** How hard it wants to its goal, and how soon it calms down. */
  readonly pull: number;
  readonly brake: number;
}

/** One step closer to its goal, or past it. */
export function swing({ at, speed }: Swing, goal: number, { pull, brake }: Feel): Swing {
  const next = speed + ((goal - at) * pull - speed * brake) * STEP_SECONDS;
  return { at: at + next * STEP_SECONDS, speed: next };
}

/** The shortest way to turn from one angle to another one. */
export const wayTo = (from: number, to: number): number =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));
