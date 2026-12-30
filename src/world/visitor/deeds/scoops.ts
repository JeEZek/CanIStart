import { mixPose } from '../pose.ts';
import type { ShowDeed } from './index.ts';
import { told } from './told.ts';

/** Bent down, both hands below something flat in the water. */
const BENDS = told({
  body: { high: -0.1, pack: 0.1 },
  hips: { lean: 0.85 },
  chest: { lean: 0.4 },
  head: { lean: -0.7 },
  both: {
    thigh: 1.25,
    knee: 1.05,
    toe: -0.2,
    arm: 1.75,
    out: 0.12,
    elbow: 0.25,
    palm: 1.5,
    fingers: 0.3,
  },
});
const LIFTS = told({
  body: { high: -0.03 },
  chest: { lean: -0.05 },
  head: { lean: -0.1 },
  both: {
    thigh: 0.5,
    knee: 0.6,
    toe: -0.1,
    arm: 1.3,
    out: 0.12,
    elbow: 0.75,
    palm: 1.5,
    fingers: 0.3,
  },
});
/** Everything goes up: his back, his arms, and the tips of his toes. */
const THROWS = told({
  body: { high: 0.02, pack: 0.3 },
  hips: { lean: -0.12 },
  chest: { lean: -0.2 },
  head: { lean: -0.5 },
  both: {
    thigh: -0.05,
    knee: 0.05,
    toe: 0.3,
    arm: 3.1,
    out: 0.16,
    elbow: 0.08,
    palm: 1.5,
    fingers: 0.1,
  },
});
const HALF = 0.5;

/**
 * Takes something out of the water with both hands and throws it up. At `part` 0 he is bent down, at a half he has it
 * before his chest, and at 1 his arms are up. Whoever stays in between for long trembles, because it is heavy.
 */
export const scoops: ShowDeed = (pose, { part }, seconds) => {
  mixPose(pose, BENDS, 1);
  mixPose(pose, LIFTS, Math.min(1, part / HALF));
  mixPose(pose, THROWS, Math.max(0, part - HALF) / HALF);
  const effort = part > 0.1 && part < 0.98 ? 1 : 0;
  const shakes = Math.sin(seconds * 41) * effort;
  pose.hips.tip += 0.05 * shakes;
  pose.left.knee += 0.12 * shakes;
  pose.right.knee -= 0.12 * shakes;
};
