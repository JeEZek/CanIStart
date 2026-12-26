import { createPanel } from '../ui/panel.ts';
import type { Story } from './story.ts';
import { type Choices, wordsFor } from './words.ts';

interface Talk {
  /** One step of the game. Whoever `knowsHow` needs no hint any more. */
  step(story: Story, knowsHow: boolean): void;
}

/** Everything that is written over the picture: the dark panel of the robot. */
export function createTalk(choices: Choices, isPaused: () => boolean): Talk {
  const panel = createPanel(isPaused);
  let said = { chapter: '', isKnown: false };
  return {
    step({ chapter }, knowsHow) {
      const isKnown = chapter === 'runs' && knowsHow;
      if (chapter === said.chapter && isKnown === said.isKnown) return;
      panel.show(isKnown ? null : wordsFor(chapter, choices));
      said = { chapter, isKnown };
    },
  };
}
