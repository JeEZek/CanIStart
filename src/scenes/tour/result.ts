/** How smooth it was. The average is in frames per second. */
export interface Speed {
  readonly average: number;
  readonly longestStopMs: number;
}
