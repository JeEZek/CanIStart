import type { Dice, Wave } from './wave.ts';

/** How a noise is drawn. */
export interface Drawing {
  /** It may have several takes that are not quite the same. */
  readonly draw: (dice: Dice, take: number) => Wave;
  /** How loud it is, in decibels. Only the difference between two of them says something. */
  readonly db: number;
  readonly takes?: number;
  /** So much its height changes from one time to the next, 0.05 is a twentieth. */
  readonly changes?: number;
}
