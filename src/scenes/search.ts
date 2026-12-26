import { STEP_SECONDS } from '../core/steps.ts';

/** So close he sees a broken thing himself. */
const SEEN = 11;
const LOST_SECONDS = 12;

/** Counts the steps in which the visitor has seen nothing that is broken. */
export function countUnseen(steps: number, distance: number): number {
  return distance < SEEN ? 0 : steps + 1;
}

/** Then an arrow shows him the way. */
export const isLost = (steps: number): boolean => steps * STEP_SECONDS > LOST_SECONDS;
