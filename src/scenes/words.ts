import { waited } from '../ui/clock.ts';
import type { Words } from '../ui/panel.ts';
import { BUILD_SECONDS, type Chapter } from './story.ts';
import * as texts from './texts.ts';

export interface Choices {
  readonly start: () => void;
  readonly showCv: () => void;
}

/** What the dark panel says in a chapter that has lasted for so many whole seconds. Null is silence. */
export function wordsFor(chapter: Chapter, seconds: number, choices: Choices): Words | null {
  switch (chapter) {
    case 'asks':
      return {
        asked: texts.ASKED,
        report: texts.WAITING + waited(seconds),
        question: texts.QUESTION,
        answers: [
          { text: texts.YES, choose: choices.start },
          { text: texts.YES_ALWAYS, choose: choices.start },
          { text: texts.NO, choose: choices.showCv },
        ],
      };
    case 'turns':
      return { report: texts.STARTING };
    case 'builds':
      return { report: texts.building(Math.min(BUILD_SECONDS, seconds + 1), BUILD_SECONDS) };
    case 'shows':
      return { report: texts.DONE };
    case 'runs':
      return { report: texts.HOW_TO_RUN };
  }
}
