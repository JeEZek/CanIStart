import type { Words } from '../ui/panel.ts';
import type { Chapter } from './story.ts';
import * as texts from './texts.ts';

export interface Choices {
  readonly start: () => void;
  readonly showCv: () => void;
}

/** What the dark panel says in a chapter. */
export function wordsFor(chapter: Chapter, choices: Choices): Words {
  switch (chapter) {
    case 'asks':
      return {
        asked: texts.ASKED,
        report: texts.WAITING,
        question: texts.QUESTION,
        answers: [
          { text: texts.YES, choose: choices.start },
          { text: texts.YES_ALWAYS, choose: choices.start },
          { text: texts.NO, choose: choices.showCv },
        ],
      };
    case 'runs':
      return { report: texts.HOW_TO_RUN };
  }
}
