import type { Wish } from '../../core/input.ts';
import type { Guide } from '../guide.ts';
import { secondsOf } from '../story.ts';
import { createRun } from './run.ts';

/** So long the robot waits for his yes. */
const WAITS_SECONDS = 3;
const NOTHING: Wish = { right: 0, ahead: 0, jump: false };

interface Plan extends Guide {
  /** From now on the person plays himself. */
  stop(): void;
}

/** What the tour does in every chapter. */
export function createPlan(trail: Parameters<typeof createRun>[0]): Plan {
  const run = createRun(trail);
  let isOver = false;
  return {
    stop() {
      isOver = true;
    },
    step(story, walker, { start }) {
      if (isOver) return null;
      if (story.chapter === 'asks' && secondsOf(story) >= WAITS_SECONDS) start();
      if (story.chapter !== 'runs') return NOTHING;
      return run(walker) ?? NOTHING;
    },
  };
}
