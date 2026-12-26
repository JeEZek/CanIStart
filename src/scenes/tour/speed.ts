import type { Speed } from './result.ts';

const SECOND = 1000;

const longest = (times: readonly number[]) =>
  Math.round(times.reduce((one, other) => Math.max(one, other), 0));

/** Frames per second, if so many pictures took so many milliseconds. */
const perSecond = (pictures: number, milliseconds: number) =>
  Math.round((pictures * SECOND * 10) / milliseconds) / 10;

function average(times: readonly number[]): number {
  return perSecond(
    times.length,
    times.reduce((sum, time) => sum + time, 0),
  );
}

/** What the times of the pictures say, in milliseconds. */
function speedOf(times: readonly number[]): Speed {
  const hasPictures = times.length > 0;
  return {
    average: hasPictures ? average(times) : 0,
    longestStopMs: longest(times),
  };
}

/** Notes how long every picture took. */
export class Stopwatch {
  #before: number | null = null;
  readonly #whole: number[] = [];

  /** A new picture begins now, so the time of the one before it is known. */
  take(now: number): void {
    const time = now - (this.#before ?? now);
    this.#before = now;
    if (time === 0) return;
    this.#whole.push(time);
  }

  get speed(): Speed {
    return speedOf(this.#whole);
  }
}
