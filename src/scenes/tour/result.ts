export type Part = 'waits' | 'builds' | 'runs' | 'ends';

/** How smooth it was. Everything but the first and the last number is in frames per second. */
export interface Speed {
  readonly pictures: number;
  readonly average: number;
  readonly slowestSecond: number;
  /** The average of the slowest 1 % of the pictures. */
  readonly slowestPercent: number;
  readonly longestStopMs: number;
}

export type Speeds = Readonly<Record<'whole' | Part, Speed>>;
