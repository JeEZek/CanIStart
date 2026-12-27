import type { Wish } from '../../core/input.ts';
import type { Look } from '../../core/pace.ts';
import type { Guide } from '../guide.ts';
import { type Chapter, secondsOf } from '../story.ts';
import type { Part } from './result.ts';
import { createRun } from './run.ts';

/** So long the robot waits for his yes. */
const WAITS_SECONDS = 3;
/** At the end of the trail he repairs one thing after the other, until Kirill offers to do the rest. */
const REPAIRS_EVERY = 30;
/** After this time all 99 other worlds stand there, and the camera is so high that it shows them. */
const BOASTS_SECONDS = 7;
const NOTHING: Wish = { right: 0, ahead: 0, jump: false };

const PARTS: Record<Chapter, Part> = {
  asks: 'waits',
  turns: 'waits',
  builds: 'builds',
  shows: 'builds',
  runs: 'runs',
  'asks again': 'runs',
  'throws back': 'runs',
  enjoys: 'runs',
  helps: 'ends',
  returns: 'ends',
  boasts: 'ends',
  'makes more': 'ends',
  begs: 'ends',
  'is over': 'ends',
};

interface Plan extends Guide {
  readonly part: Part;
  /** How the look of the pictures has changed on the way. */
  readonly looks: readonly string[];
  readonly isOver: boolean;
  /** From now on the person plays himself. */
  stop(): void;
}

const describe = ({ pixels, hasLens, isPlain }: Look) =>
  [`${Math.round(pixels * 100)} % of the pixels`, hasLens && 'lens', isPlain && 'plain']
    .filter(Boolean)
    .join(', ');

/** What the tour does in every chapter. It takes the same way through the story as a person. */
export function createPlan(trail: Parameters<typeof createRun>[0]): Plan {
  const run = createRun(trail);
  let part: Part = 'waits';
  let isOver = false;
  let atTheEnd = 0;
  let seen: Look | null = null;
  const looks: string[] = [];
  return {
    get part() {
      return part;
    },
    looks,
    see(look) {
      if (look !== seen) looks.push(`${part}: ${describe(look)}`);
      seen = look;
    },
    get isOver() {
      return isOver;
    },
    stop() {
      isOver = true;
    },
    step(story, walker, { start, askHelp, repair }) {
      if (isOver) return null;
      part = PARTS[story.chapter];
      const seconds = secondsOf(story);
      if (story.chapter === 'asks' && seconds >= WAITS_SECONDS) start();
      if (story.chapter === 'boasts' && seconds >= BOASTS_SECONDS) isOver = true;
      if (story.chapter !== 'runs') return NOTHING;
      const wish = run(walker);
      if (wish) return wish;
      if (++atTheEnd % REPAIRS_EVERY === 0) repair();
      // Until enough is repaired nobody hears it.
      askHelp();
      return NOTHING;
    },
  };
}
