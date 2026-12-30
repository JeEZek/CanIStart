import { STEP_SECONDS } from '../core/steps.ts';
import type { Story } from './story.ts';

/** How long he has searched and repaired. */
export function createRecord() {
  let steps = 0;
  let wasHelped = false;
  return {
    /** So long it took him, null if Kirill has helped. */
    get seconds(): number | null {
      return wasHelped ? null : Math.max(1, Math.round(steps * STEP_SECONDS));
    },
    step({ chapter }: Story): void {
      if (chapter === 'runs') steps++;
      wasHelped ||= chapter === 'helps';
    },
  };
}
