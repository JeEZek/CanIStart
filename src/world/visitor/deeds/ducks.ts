import { mixPose } from '../pose.ts';
import type { ShowDeed } from './index.ts';
import { told } from './told.ts';

/** He still wonders what this is going to be. */
const WAITS = told({
  hips: { lean: 0.05 },
  head: { lean: 0.05, tip: 0.18 },
  both: { twist: 0, palm: 1.2, fingers: 1.5, arm: 0.75, out: 0.05, elbow: 1.2 },
  left: { thigh: 0.3, knee: 0.35 },
  right: { thigh: -0.25, knee: 0.12, toe: 0.1 },
});
/** Water hits him in the face: he bends back, one arm and one leg go up. */
const HIT = told({
  hips: { lean: -0.5, tip: 0.2 },
  chest: { lean: -0.35 },
  head: { lean: -0.5 },
  left: { arm: 2.2, out: 1.1, twist: 0, elbow: 0.3, palm: 0, fingers: 0, thigh: 1.35, knee: 0.3 },
  right: {
    arm: 1.2,
    out: 0.05,
    twist: 0,
    elbow: 0.8,
    palm: 1.2,
    fingers: 1.5,
    thigh: 0.25,
    knee: 0.5,
  },
});

/** Something wet comes. At `part` 1 it has just hit him in the face, and then he shakes his head. */
export const ducks: ShowDeed = (pose, { part }, seconds) => {
  mixPose(pose, WAITS, 1);
  mixPose(pose, HIT, part);
  pose.head.turn += 1.8 * Math.sin(seconds * 34) * part * (1 - part);
};
