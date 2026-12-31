import type { Wish } from '../core/input.ts';
import type { Walker } from '../core/walk.ts';

/** What the visitor has not done yet, so the page still shows him how. */
export interface Lessons {
  readonly run: boolean;
  readonly jump: boolean;
}

/** Who has run so far, in meters, knows how to do it. */
const RUNS_WAY = 3;
/** Who has run so far without a jump does not want one. */
const TIRES_WAY = 70;

interface Speaker {
  readonly isSpeaking: boolean;
}

/** Watches the visitor and says what he still has to learn. While somebody else tells him what to do that is nothing. */
export function createLearning(other: Speaker): (walker: Walker, wish: Wish) => Lessons {
  let hasUsedSpace = false;
  return ({ way }, { jump, grabs }) => {
    // Beside an orange part space does not make him jump, he takes hold of it.
    hasUsedSpace ||= jump || grabs !== undefined;
    const isQuiet = !other.isSpeaking;
    return {
      run: isQuiet && way < RUNS_WAY,
      jump: isQuiet && !hasUsedSpace && way < TIRES_WAY,
    };
  };
}
