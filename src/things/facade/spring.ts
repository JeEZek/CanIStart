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
