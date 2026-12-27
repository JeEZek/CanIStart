import type { Part, Speed, Speeds } from './result.ts';

const SECOND = 1000;
const SLOWEST_PART = 0.01;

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

/** A second may begin with any picture. Otherwise a jerk between two full seconds would count only half. */
function slowestSecond(times: readonly number[]): number {
  let slowest = Number.POSITIVE_INFINITY;
  let first = 0;
  let long = 0;
  times.forEach((time, last) => {
    long += time;
    // What is left is the shortest row of pictures that ends here and lasts a second.
    while (long - (times[first] ?? 0) >= SECOND) long -= times[first++] ?? 0;
    if (long >= SECOND) slowest = Math.min(slowest, perSecond(last - first + 1, long));
  });
  return Number.isFinite(slowest) ? slowest : average(times);
}

function slowestPercent(times: readonly number[]): number {
  const count = Math.ceil(times.length * SLOWEST_PART);
  return average(times.toSorted((a, b) => b - a).slice(0, count));
}

/** What the times of the pictures say, in milliseconds and in their order. */
export function speedOf(times: readonly number[]): Speed {
  const hasPictures = times.length > 0;
  return {
    pictures: times.length,
    average: hasPictures ? average(times) : 0,
    slowestSecond: hasPictures ? slowestSecond(times) : 0,
    slowestPercent: hasPictures ? slowestPercent(times) : 0,
    longestStopMs: longest(times),
  };
}

/** Notes how long every picture took and in which part of the tour. */
export class Stopwatch {
  #before: number | null = null;
  readonly #whole: number[] = [];
  readonly #parts: Record<Part, number[]> = { waits: [], builds: [], runs: [], ends: [] };

  /** A new picture begins now. The part is the one of the picture before it, whose time is known now. */
  take(now: number, part: Part): void {
    const time = now - (this.#before ?? now);
    this.#before = now;
    if (time === 0) return;
    this.#whole.push(time);
    this.#parts[part].push(time);
  }

  get speeds(): Speeds {
    return {
      whole: speedOf(this.#whole),
      waits: speedOf(this.#parts.waits),
      builds: speedOf(this.#parts.builds),
      runs: speedOf(this.#parts.runs),
      ends: speedOf(this.#parts.ends),
    };
  }
}
