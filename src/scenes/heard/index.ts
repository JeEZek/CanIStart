import { createSpeaker } from '../../sound/index.ts';
import { listenToButtons } from '../../ui/presses.ts';
import { createSoundButton } from '../../ui/soundButton.ts';
import type { Point } from '../../world/map.ts';
import { SOUND_OFF, SOUND_ON } from '../texts.ts';

/** What one hears of the game. It only looks at every step and never changes anything. */
export function createHearing() {
  const speaker = createSpeaker();
  createSoundButton({ off: SOUND_OFF, on: SOUND_ON }, speaker.turn);
  listenToButtons(() => speaker.play({ name: 'press' }));
  return {
    /** One step of the game. `him` is the visitor. */
    step(him: Point): void {
      speaker.step([], him);
    },
  };
}
