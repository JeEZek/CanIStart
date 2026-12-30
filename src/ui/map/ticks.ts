import { STEP_SECONDS } from '../../core/steps.ts';

/** Between two ticks there are so many seconds, so that one sees each of them. */
const ONE_BY_ONE = 0.5;

/** Counts how long ago every task got its tick, below 0 it is still to do. If many are done at once, the ticks come one after the other. */
export function createTicks(all: number) {
  const ages = Array.from({ length: all }, () => -1);
  let wait = 0;
  return {
    ages: ages as readonly number[],
    step(done: readonly boolean[]): void {
      ages.forEach((age, i) => {
        if (age >= 0) ages[i] = age + STEP_SECONDS;
      });
      wait -= STEP_SECONDS;
      if (wait > 0) return;
      const next = ages.findIndex((age, i) => age < 0 && done[i]);
      if (next < 0) return;
      ages[next] = 0;
      wait = ONE_BY_ONE;
    },
  };
}
