import type { Act, Deed } from '../../../core/act.ts';
import { createPose, mixPose, type Pose } from '../pose.ts';
import { towards } from '../towards.ts';
import { climbs } from './climbs.ts';

/** Sets every joint. `seconds` is the time of the game, for everything that sways and trembles. */
export type ShowDeed = (pose: Pose, act: Act, seconds: number) => void;

const DEEDS: Readonly<Record<Deed, ShowDeed>> = {
  climbs,
};

/** So fast he changes to it and back again, per second. */
const HASTE = 14;

/** Adds what something does with him. Afterwards he comes back softly to what he does himself. */
export function createActing() {
  const other = createPose();
  let last: Act | null = null;
  let part = 0;
  return (pose: Pose, act: Act | null, seconds: number, passed: number): void => {
    part = towards(part, act ? 1 : 0, HASTE, passed);
    last = act ?? last;
    if (part < 0.01 || !last) return;
    DEEDS[last.deed](other, last, seconds);
    mixPose(pose, other, part);
  };
}
