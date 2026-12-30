import type { Act } from '../../core/act.ts';
import type { Grasp } from '../../core/grab.ts';
import type { Walker } from '../../core/walk.ts';
import type { Story } from '../story.ts';

/** One step of the game, as far as one can hear it. Whoever compares two of them knows what has happened. */
export interface Moment {
  readonly story: Story;
  readonly him: Walker;
  /** What he does when he does not simply run. */
  readonly act: Act | null;
  readonly grasp: Grasp;
  /** Which things are repaired, in the order of the list. */
  readonly done: readonly boolean[];
}
