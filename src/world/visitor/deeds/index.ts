import type { Act, Deed } from '../../../core/act.ts';
import { stand } from '../moves.ts';
import { createPose, mixPose, type Pose } from '../pose.ts';
import { towards } from '../towards.ts';
import { braces } from './braces.ts';
import { cheers } from './cheers.ts';
import { climbs } from './climbs.ts';
import { cowers } from './cowers.ts';
import { ducks } from './ducks.ts';
import { flies } from './flies.ts';
import { hangs } from './hangs.ts';
import { peeks } from './peeks.ts';
import { picnics } from './picnics.ts';
import { pushes } from './pushes.ts';
import { rides } from './rides.ts';
import { scoops } from './scoops.ts';
import { slides } from './slides.ts';
import { tugs } from './tugs.ts';

/** Sets every joint. `seconds` is the time of the game, for everything that sways and trembles. */
export type ShowDeed = (pose: Pose, act: Act, seconds: number) => void;

const DEEDS: Readonly<Record<Deed, ShowDeed>> = {
  climbs,
  slides,
  pushes,
  rides,
  ducks,
  scoops,
  cheers,
  hangs,
  flies,
  picnics,
  tugs,
  cowers,
  peeks,
  braces,
};

/** So fast he changes to it, to the next one and back again, per second. */
const HASTE = 14;

/** Adds what something does with him. Afterwards he comes back softly to what he does himself. */
export function createActing() {
  const other = createPose();
  const old = createPose();
  let last: Act | null = null;
  let part = 0;
  /** How much of the last change from one deed to the next is over. */
  let changed = 1;
  return (pose: Pose, act: Act | null, seconds: number, passed: number): void => {
    if (act && last && act.deed !== last.deed) {
      mixPose(old, other, 1);
      changed = part < 0.01 ? 1 : 0;
    }
    part = towards(part, act ? 1 : 0, HASTE, passed);
    changed = towards(changed, 1, HASTE, passed);
    last = act ?? last;
    if (part < 0.01 || !last) return;
    // Nothing of the last deed is left, for example his fright.
    stand(other, seconds);
    DEEDS[last.deed](other, last, seconds);
    mixPose(other, old, 1 - changed);
    mixPose(pose, other, part);
  };
}
