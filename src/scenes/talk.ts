import { STEP_SECONDS } from '../core/steps.ts';
import type { Walker } from '../core/walk.ts';
import { createChecklist } from '../ui/checklist.ts';
import type { Sketch } from '../ui/map/drawing.ts';
import { createMap } from '../ui/map/index.ts';
import { createPanel } from '../ui/panel.ts';
import { isListOpen } from './checks.ts';
import { PLACES } from './places.ts';
import { isFree, offersHelp, type Progress, type Story, secondsOf } from './story.ts';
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
  readonly progress: Progress;
  /** He needs no hint any more. */
  readonly knowsHow: boolean;
}

interface Asks extends Omit<Choices, 'sayNever'> {
  /** He is tired and leaves the rest to Kirill. */
  readonly askHelp: () => void;
}

/** Everything that is written over the picture: the dark panel of the robot, and the yellow note of Kirill with his map. */
export function createTalk(sketch: Sketch, asks: Asks, isPaused: () => boolean): Talk {
  const panel = createPanel(isPaused);
  const map = createMap(sketch, texts.YOU, isPaused);
  const checklist = createChecklist(
    {
      title: texts.PLEASE_CHECK,
      tasks: Object.keys(PLACES).map((name) => texts.TASKS[name as keyof typeof PLACES]),
      help: texts.LET_KIRILL,
      signature: texts.KIRILL,
      progress: texts.progress,
      map: texts.MAP,
      list: texts.LIST,
      you: texts.YOU,
    },
    sketch,
    asks.askHelp,
    isPaused,
  );
  let said = { chapter: '', second: 0, question: '' };
  let ticked = 0;
  let searched = 0;
  let wasHelped = false;
  let hasPromised = false;
  const choices: Choices = {
    ...asks,
    sayNever() {
      hasPromised = true;
      asks.sayNotYet();
    },
  };
  return {
    step(story, { walker, done, progress, knowsHow }) {
      const { chapter } = story;
      if (chapter === 'runs') searched++;
      wasHelped ||= chapter === 'helps';
      checklist.offerHelp(offersHelp(story, progress));
      checklist.locate(walker);
      // Before that there is no village, and later the map would cover the question of the robot.
      map.step(walker, done, isFree(story) || chapter === 'helps');
      if (progress.done !== ticked) checklist.tick(done);
      ticked = progress.done;
      if (isListOpen(story)) checklist.open();
      const second = Math.floor(secondsOf(story));
      if (chapter === said.chapter && second === said.second) return;
      // The last words of the robot are large, or nobody sees what the note covers.
      document.body.classList.toggle('is-done', chapter === 'shows');
      // The map is for running. Later it would cover the question of the robot.
      if (chapter !== said.chapter && chapter !== 'runs') checklist.showList();
      // The end needs the whole picture.
      if (chapter !== said.chapter && chapter === 'returns') checklist.fold();
      const time = wasHelped ? null : Math.round(searched * STEP_SECONDS);
      const isKnown = chapter === 'runs' && knowsHow;
      const memory = { time, isAllChecked: progress.done === progress.all, hasPromised };
      const words = isKnown ? null : wordsFor(chapter, second, memory, choices);
      const question = words?.question ?? '';
      const isSame = chapter === said.chapter && question === said.question;
      if (words && isSame) panel.report(words.report);
      else panel.show(words);
      said = { chapter, second, question };
    },
  };
}
