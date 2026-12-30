import { STEP_SECONDS } from '../core/steps.ts';
import type { AwardWords } from '../world/party/award.ts';
import type { Progress, Story } from './story.ts';
import * as texts from './texts.ts';

/** Under this name the browser of the visitor remembers his best time. Nobody else sees it. */
const NAME = 'can-i-start best seconds';

function readBest(): number | null {
  try {
    return Number(localStorage.getItem(NAME)) || null;
  } catch {
    // Some browsers do not remember anything.
    return null;
  }
}

function writeBest(seconds: number): void {
  try {
    localStorage.setItem(NAME, `${seconds}`);
  } catch {
    // Then every time is his first one.
  }
}

/** How long he has searched and repaired, and how fast he was before. */
export function createRecord() {
  let steps = 0;
  let wasHelped = false;
  const seconds = () => Math.max(1, Math.round(steps * STEP_SECONDS));
  return {
    /** So long it took him, null if Kirill has helped. */
    get seconds(): number | null {
      return wasHelped ? null : seconds();
    },
    step({ chapter }: Story): void {
      if (chapter === 'runs') steps++;
      wasHelped ||= chapter === 'helps';
    },
    /** He has checked everything himself. Returns what stands on his card, and remembers his time. */
    finish({ done, all }: Progress): AwardWords {
      const now = seconds();
      const before = readBest();
      const best = Math.min(now, before ?? now);
      writeBest(best);
      return {
        title: texts.CHECKED,
        count: texts.progress(done, all),
        ticks: done,
        time: texts.minutes(now),
        best: before === null ? null : texts.best(best),
      };
    },
  };
}
