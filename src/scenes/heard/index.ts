import type { Noise } from '../../shared/noise.ts';
import { createSpeaker } from '../../sound/index.ts';
import type { Thing } from '../../things/contract.ts';
import { listenToButtons } from '../../ui/presses.ts';
import { createSoundButton } from '../../ui/soundButton.ts';
import type { Point } from '../../world/map.ts';
import type { Placed } from '../placing.ts';
import { SOUND_OFF, SOUND_ON } from '../texts.ts';
import { createBumps } from './bumps.ts';
import { createClimbing } from './climbing.ts';
import { endingOf } from './ending.ts';
import { createFeet } from './feet.ts';
import { createHands } from './hands.ts';
import { joyOf } from './joy.ts';
import type { Moment } from './moment.ts';
import { createOpening } from './opening.ts';
import { createPaper, type Paper } from './paper.ts';
import { noisesOfThings } from './things.ts';

/** What one hears of the game. It only looks at every step and never changes anything. */
export function createHearing(things: Placed<Thing>['all'], trees: readonly Point[]) {
  const speaker = createSpeaker();
  createSoundButton({ off: SOUND_OFF, on: SOUND_ON }, speaker.turn);
  listenToButtons(() => speaker.play({ name: 'press' }));
  const paper = createPaper();
  const opening = createOpening(trees);
  const feet = createFeet();
  const climbing = createClimbing();
  const bumps = createBumps();
  const hands = createHands();
  let before: Moment | null = null;

  return {
    /** Something lies in front of the game, or somebody has put it away. It is asked in every step, also while the game waits. */
    read(now: Paper): void {
      paper(now).forEach(speaker.play);
    },
    /** One step of the game. `isAbove`: from high above nobody hears what goes on in the village. */
    step(now: Moment, isAbove: boolean): void {
      const last = before ?? now;
      before = { ...now, done: [...now.done] };
      const told = isAbove ? [] : noisesOfThings(things);
      const all: readonly (readonly Noise[])[] = [
        told,
        opening(now.story),
        endingOf(now.story, last.story),
        feet(now, last),
        climbing(now, last),
        bumps(now, last, told),
        hands(now, last),
        joyOf(now, last),
      ];
      speaker.step(all.flat(), now.him);
    },
  };
}
