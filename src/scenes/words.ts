import { waited } from '../ui/clock.ts';
import type { Words } from '../ui/panel.ts';
import type { Chapter } from './story.ts';
import * as texts from './texts.ts';

export interface Choices {
  readonly start: () => void;
  readonly sayNotYet: () => void;
  readonly sayNever: () => void;
  readonly lookAround: () => void;
  readonly callKirill: () => void;
}

/** What the robot remembers. */
interface Memory {
  /** Somebody plays on a phone. */
  readonly hasThumbs: boolean;
  /** How long the visitor needed for everything, null if Kirill has helped him. */
  readonly time: number | null;
  readonly isAllChecked: boolean;
  /** He has promised never to ask again. */
  readonly hasPromised: boolean;
}

/** After so many seconds he has landed beside the visitor. */
const LANDS = 1;

/** What the dark panel says in a chapter that has lasted for so many whole seconds. Null is silence. */
export function wordsFor(
  chapter: Chapter,
  seconds: number,
  { hasThumbs, time, isAllChecked, hasPromised }: Memory,
  choices: Choices,
): Words | null {
  switch (chapter) {
    case 'asks':
      return {
        asked: texts.ASKED,
        when: texts.ASKED_WHEN,
        tasks: [
          { state: 'done', text: texts.HAS_READ, took: texts.READING_TOOK },
          { state: 'now', text: texts.WAITING },
          { state: 'next', text: texts.WILL_BUILD },
        ],
        report: waited(seconds),
        question: texts.QUESTION,
        answers: [
          { text: texts.YES, choose: choices.start },
          { text: texts.YES_ALWAYS, choose: choices.start },
          { text: texts.NO, choose: choices.callKirill },
        ],
      };
    case 'shows':
      return { report: texts.DONE };
    case 'runs':
      // On a computer the keys at the lower edge say it.
      return hasThumbs ? { report: texts.HOW_TO_RUN_BY_THUMBS } : null;
    case 'builds':
    case 'enjoys':
    case 'copies':
    case 'calls':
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
      return {
        report: texts.returned(time),
        question: texts.RETURN_QUESTION,
        answers: [
          { text: texts.CALL_KIRILL, choose: choices.callKirill },
          { text: texts.LOOK_AROUND, choose: choices.lookAround },
        ],
      };
    case 'makes more':
      return { report: texts.TAKE_YOUR_TIME };
    case 'begs':
      return {
        report: texts.THEY_WAIT,
        question: texts.CAN_KIRILL,
        answers: [{ text: texts.YES, choose: choices.callKirill }],
      };
  }
}
