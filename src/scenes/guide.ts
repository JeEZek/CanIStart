import type { Wish } from '../core/input.ts';
import type { Walker } from '../core/walk.ts';
import type { Story } from './story.ts';

/** What a guide may do in the story. A person does it with a button. */
export interface Hands {
  readonly start: () => void;
}

/** Somebody who plays instead of the person, for example the tour. */
export interface Guide {
  /** One step of the game. He says what he wants, null leaves it to the person. */
  step(story: Story, walker: Walker, hands: Hands): Wish | null;
}
