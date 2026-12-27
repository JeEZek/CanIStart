import type { Wish } from '../core/input.ts';
import type { Walker } from '../core/walk.ts';

/** Who has run so far and used space once needs no hint any more, and who has run very far does not want one. */
const LEARNS_WAY = 15;
const TIRES_WAY = 70;

interface Speaker {
  readonly isSpeaking: boolean;
}

/** Watches the visitor and says whether he knows how to play, or whether somebody else tells him what to do. */
export function createLearning(other: Speaker): (walker: Walker, wish: Wish) => boolean {
  let hasUsedSpace = false;
  return ({ way }, { jump, grabs }) => {
    // Beside an orange part space does not make him jump, he takes hold of it.
    hasUsedSpace ||= jump || grabs !== undefined;
    return other.isSpeaking || way > (hasUsedSpace ? LEARNS_WAY : TIRES_WAY);
  };
}
