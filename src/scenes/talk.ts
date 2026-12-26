import { createChecklist } from '../ui/checklist.ts';
import { createPanel } from '../ui/panel.ts';
import { PLACES } from './places.ts';
import { type Story, secondsOf } from './story.ts';
import * as texts from './texts.ts';
import { type Choices, wordsFor } from './words.ts';

interface Talk {
  /** One step of the game. Whoever `knowsHow` needs no hint any more. */
  step(story: Story, knowsHow: boolean): void;
}

/** Everything that is written over the picture: the dark panel of the robot and the yellow note of Kirill. */
export function createTalk(choices: Choices, isPaused: () => boolean): Talk {
  const panel = createPanel(isPaused);
  const checklist = createChecklist({
    title: texts.PLEASE_CHECK,
    tasks: Object.keys(PLACES).map((name) => texts.TASKS[name as keyof typeof PLACES]),
    signature: texts.KIRILL,
  });
  let said = { chapter: '', second: 0 };
  return {
    step(story, knowsHow) {
      const { chapter } = story;
      const second = Math.floor(secondsOf(story));
      if (chapter === said.chapter && second === said.second) return;
      if (chapter === 'builds') checklist.open();
      const isKnown = chapter === 'runs' && knowsHow;
      const words = isKnown ? null : wordsFor(chapter, second, choices);
      if (words && chapter === said.chapter) panel.report(words.report);
      else panel.show(words);
      said = { chapter, second };
    },
  };
}
