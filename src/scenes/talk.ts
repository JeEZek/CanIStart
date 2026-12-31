import type { Walker } from '../core/walk.ts';
import { createChecklist } from '../ui/checklist.ts';
import { createKeys } from '../ui/keys.ts';
import { createMap, type Plan } from '../ui/map/index.ts';
import { createPanel } from '../ui/panel.ts';
import { isListOpen } from './checks.ts';
import type { Lessons } from './learning.ts';
import { isFree, offersHelp, type Progress, type Story, secondsOf } from './story.ts';
import * as texts from './texts.ts';
import { type Choices, wordsFor } from './words.ts';

interface Talk {
  /** Does somebody look at the map of Kirill? */
  readonly isMapUp: boolean;
  /** One step of the game. */
  step(story: Story, now: Moment): void;
  /** `share` says how far the game is on its way to the next step. */
  draw(share: number): void;
}

/** What the visitor has done until now. */
interface Moment {
  readonly walker: Walker;
  readonly done: readonly boolean[];
  readonly progress: Progress;
  readonly lessons: Lessons;
  /** So long it took him until now, null if Kirill has helped. */
  readonly seconds: number | null;
}

interface Asks extends Omit<Choices, 'sayNever'> {
  /** He is tired and leaves the rest to Kirill. */
  readonly askHelp: () => void;
}

/** May he take the map? At first there is no village, and from above the map would cover the question of the robot. */
const hasMap = (story: Story): boolean =>
  isFree(story) || story.chapter === 'helps' || story.chapter === 'begs';

/** Everything that is written over the picture: the dark panel of the robot, and the yellow note of Kirill with his map. */
export function createTalk(plan: Plan, asks: Asks, isPaused: () => boolean): Talk {
  const panel = createPanel(isPaused);
  const map = createMap(plan, texts.KIRILL, isPaused);
  const isPhone = matchMedia('(pointer: coarse)').matches;
  // A phone has a stick and a button, and they say themselves what they do.
  const keys = isPhone
    ? null
    : createKeys({
        run: texts.RUNS,
        jump: texts.JUMPS,
        space: texts.SPACE,
        heard: texts.HOW_TO_RUN,
      });
  const checklist = createChecklist(
    {
      title: texts.PLEASE_CHECK,
      tasks: plan.tasks.map(({ text }) => text),
      help: texts.LET_KIRILL,
      signature: texts.KIRILL,
      progress: texts.progress,
      key: isPhone ? texts.TAP : texts.TAB,
      map: texts.MAP,
      way: isPhone ? texts.SHOW_MAP : null,
    },
    asks.askHelp,
    map.toggle,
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
    get isMapUp() {
      return map.isUp;
    },
    step(story, { walker, done, progress, lessons, seconds: time }) {
      const { chapter } = story;
      const mayRun = chapter === 'runs';
      keys?.show(mayRun && lessons.run, mayRun && lessons.jump);
      checklist.offerHelp(offersHelp(story, progress));
      const isMapThere = hasMap(story);
      map.step(walker, done, isMapThere);
      checklist.offerMap(isMapThere);
      if (progress.done !== ticked) checklist.tick(done);
      ticked = progress.done;
      if (isListOpen(story)) checklist.open();
      const second = Math.floor(secondsOf(story));
      if (chapter === said.chapter && second === said.second) return;
      // The last words of the robot are large, or nobody sees what the note covers.
      document.body.classList.toggle('is-done', chapter === 'shows');
      // On a small screen it would hide his card.
      if (chapter !== said.chapter && chapter === 'enjoys') checklist.makeRoom();
      // The end needs the whole picture.
      if (chapter !== said.chapter && chapter === 'copies') checklist.fold();
      const isKnown = mayRun && !lessons.run && !lessons.jump;
      const isAllChecked = progress.done === progress.all;
      const memory = { hasThumbs: isPhone, time, isAllChecked, hasPromised };
      const words = isKnown ? null : wordsFor(chapter, second, memory, choices);
      const question = words?.question ?? '';
      const isSame = chapter === said.chapter && question === said.question;
      if (words && isSame) panel.report(words.report);
      else panel.show(words);
      said = { chapter, second, question };
    },
    draw: map.draw,
  };
}
