import { STEP_SECONDS } from '../../core/steps.ts';
import { part } from './motion.ts';

/** Between two ticks there are so many seconds, so that one sees each of them. */
const ONE_BY_ONE = 0.5;
/** So long is the leap of a sticker. */
const LEAP = 0.62;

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

/** How a sticker behaves after the repair: it leaps up, gets its colours, lands, and the tick is drawn. */
interface Joy {
  /** How high it is, measured in its own size. */
  readonly lift: number;
  readonly size: number;
  readonly colour: number;
  readonly tick: number;
  readonly burst: number;
}

export function joyAt(age: number): Joy {
  const leap = Math.sin(part(age, 0, LEAP) * Math.PI);
  return {
    lift: leap * 0.55,
    size: 1 + leap * 0.75,
    colour: part(age, 0.06, 0.42),
    tick: part(age, 0.5, 0.78),
    burst: part(age, 0.42, 0.95),
  };
}
