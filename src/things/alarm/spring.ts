import { STEP_SECONDS } from '../../core/steps.ts';

/** A number that swings around its goal like something heavy on a rope. */
export interface Spring {
  readonly at: number;
  readonly speed: number;
}

interface Feel {
  /** How hard it wants there, and how soon it calms down. */
  readonly pull: number;
  readonly brake: number;
}

export function swing({ at, speed }: Spring, to: number, { pull, brake }: Feel): Spring {
  const next = speed + ((to - at) * pull - speed * brake) * STEP_SECONDS;
  return { at: at + next * STEP_SECONDS, speed: next };
}

/** Where it is between two steps, `share` of the way to the last one. */
export const seen = ({ at, speed }: Spring, share: number): number =>
  at - speed * (1 - share) * STEP_SECONDS;
