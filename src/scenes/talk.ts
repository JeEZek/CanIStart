import type { Walker } from '../core/walk.ts';
import { createChecklist } from '../ui/checklist.ts';
import type { Sketch } from '../ui/map.ts';
import { createPanel } from '../ui/panel.ts';
import { PLACES } from './places.ts';
import { type Story, secondsOf } from './story.ts';
import * as texts from './texts.ts';
import { type Choices, wordsFor } from './words.ts';

interface Talk {
  /** One step of the game. */
  step(story: Story, now: Moment): void;
}

/** What the visitor has done until now. */
interface Moment {
  readonly walker: Walker;
  readonly done: readonly boolean[];
  /** He needs no hint any more. */
  readonly knowsHow: boolean;
}

type Asks = Omit<Choices, 'sayNever'>;

/** Everything that is written over the picture: the dark panel of the robot and the yellow note of Kirill. */
export function createTalk(sketch: Sketch, asks: Asks, isPaused: () => boolean): Talk {
  const panel = createPanel(isPaused);
  const checklist = createChecklist(
    {
      title: texts.PLEASE_CHECK,
      tasks: Object.keys(PLACES).map((name) => texts.TASKS[name as keyof typeof PLACES]),
      signature: texts.KIRILL,
      progress: texts.progress,
      map: texts.MAP,
      list: texts.LIST,
      you: texts.YOU,
    },
    sketch,
    isPaused,
  );
  let said = { chapter: '', second: 0, question: '' };
  let ticked = 0;
  let hasPromised = false;
  const choices: Choices = {
    ...asks,
    sayNever() {
      hasPromised = true;
      asks.sayNotYet();
    },
  };
  return {
    step(story, { walker, done, knowsHow }) {
      const { chapter } = story;
      checklist.locate(walker);
      const count = done.filter(Boolean).length;
      if (count !== ticked) checklist.tick(done);
      ticked = count;
      const second = Math.floor(secondsOf(story));
      if (chapter === said.chapter && second === said.second) return;
      if (chapter === 'builds') checklist.open();
      // The map is for running. Later it would cover the question of the robot.
      if (chapter !== said.chapter && chapter !== 'runs') checklist.showList();
      const isKnown = chapter === 'runs' && knowsHow;
      const memory = { isAllChecked: count === done.length, hasPromised };
      const words = isKnown ? null : wordsFor(chapter, second, memory, choices);
      const question = words?.question ?? '';
      const isSame = chapter === said.chapter && question === said.question;
      if (words && isSame) panel.report(words.report);
      else panel.show(words);
      said = { chapter, second, question };
    },
  };
}
