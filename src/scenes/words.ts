import { waited } from '../ui/clock.ts';
import type { Words } from '../ui/panel.ts';
import { LONG } from '../world/building/clock.ts';
import type { Chapter } from './story.ts';
import * as texts from './texts.ts';

const SECONDS = Math.floor(LONG.builds);

export interface Choices {
  readonly start: () => void;
  readonly sayNotYet: () => void;
  readonly sayNever: () => void;
  readonly checkAll: () => void;
  readonly callKirill: () => void;
}

/** What the robot remembers. */
interface Memory {
  /** How long the visitor needed for everything, null if Kirill has helped him. */
  readonly time: number | null;
  readonly isAllChecked: boolean;
  /** He has promised never to ask again. */
  readonly hasPromised: boolean;
}

/** After so many seconds he has landed beside the visitor. */
const LANDS = 1;
/** After so many seconds everybody has seen the 99 others. */
const SEEN = 4;

/** What the dark panel says in a chapter that has lasted for so many whole seconds. Null is silence. */
export function wordsFor(
  chapter: Chapter,
  seconds: number,
  { time, isAllChecked, hasPromised }: Memory,
  choices: Choices,
): Words | null {
  switch (chapter) {
    case 'asks':
      return {
        asked: texts.ASKED,
        report: texts.WAITING + waited(seconds),
        question: texts.QUESTION,
        answers: [
          { text: texts.YES, choose: choices.start },
          { text: texts.YES_ALWAYS, choose: choices.start },
          { text: texts.NO, choose: choices.callKirill },
        ],
      };
    case 'builds':
      return { report: texts.building(Math.min(SECONDS, seconds + 1), SECONDS) };
    case 'shows':
      return { report: texts.DONE };
    case 'runs':
      return { report: texts.HOW_TO_RUN };
    case 'enjoys':
    case 'is over':
      return null;
    case 'asks again':
      if (seconds < LANDS) return null;
      return {
        report: hasPromised ? texts.ASKS_ANYWAY : texts.EMPTY_HERE,
        question: texts.START_HERE,
        answers: [
          { text: isAllChecked ? texts.NO_THANKS : texts.NOT_YET, choose: choices.sayNotYet },
          { text: texts.NEVER, choose: choices.sayNever },
        ],
      };
    case 'throws back':
      return { report: hasPromised ? texts.PROMISES : texts.WAITS };
    case 'helps':
      return { report: texts.KIRILL_HELPS };
    case 'returns':
      return { report: texts.returned(time) };
    case 'boasts':
      if (seconds < SEEN) return { report: texts.returned(time) };
      return {
        report: texts.returned(time),
        question: texts.RETURN_QUESTION,
        answers: [
          { text: texts.CHECK_ALL, choose: choices.checkAll },
          { text: texts.CALL_KIRILL, choose: choices.callKirill },
        ],
      };
    case 'makes more':
      return { report: texts.MORE };
    case 'begs':
      return {
        report: texts.EVEN_MORE,
        question: texts.RETURN_QUESTION,
        answers: [{ text: texts.CALL_KIRILL, choose: choices.callKirill }],
      };
  }
}
