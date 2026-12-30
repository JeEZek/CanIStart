import type { Walker } from './walk.ts';

/** What the visitor does when he does not simply run. `world/visitor/deeds/` has a pose for each of them. */
export type Deed = 'climbs' | 'slides';

/** For a while he does not simply run, and his body follows. */
export interface Act {
  readonly deed: Deed;
  /** Where he is now. */
  readonly walker: Walker;
  /** How far he is with it, from 0 to 1, or how strongly he does it. Every pose says what it means. */
  readonly part: number;
}
