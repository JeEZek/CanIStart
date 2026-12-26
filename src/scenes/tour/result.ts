/** How smooth it was. Everything but the last number is in frames per second. */
export interface Speed {
  readonly average: number;
  readonly slowestSecond: number;
  /** The average of the slowest 1 % of the pictures. */
  readonly slowestPercent: number;
  readonly longestStopMs: number;
}
