import type { Wish } from '../core/input.ts';
import type { Look } from '../core/pace.ts';
import type { Walker } from '../core/walk.ts';
import type { Story } from './story.ts';

/** What a guide may do in the story. A person does the first two with a button. */
export interface Hands {
  readonly start: () => void;
  readonly askHelp: () => void;
  /** Repairs the nearest thing, as Kirill does when he helps. */
  readonly repair: () => void;
}

/** Somebody who plays instead of the person, for example the tour that measures the speed. */
export interface Guide {
  /** One step of the game. He says what he wants, null leaves it to the person. */
  step(story: Story, walker: Walker, hands: Hands): Wish | null;
  /** Tells him before every picture how much of its beauty it keeps. */
  see(look: Look): void;
}
