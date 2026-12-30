import { stand } from '../moves.ts';
import { both } from './both.ts';
import type { ShowDeed } from './index.ts';

/** Sits on a blanket with his legs in front of him and throws up his arms. */
export const picnics: ShowDeed = (pose, _, seconds) => {
  stand(pose, seconds);
  const joy = Math.sin(seconds * 12);
  both(pose, { out: 0.45, twist: 0, elbow: 0.25, fingers: 0, thigh: 1.35, knee: 0.2, toe: -0.2 });
  pose.left.arm = 2.7 + 0.18 * joy;
  pose.right.arm = 2.7 - 0.18 * joy;
  pose.body.high = -0.255;
  pose.hips.lean = -0.12;
  pose.chest.tip = 0.06 * joy;
  pose.head.lean = -0.12;
  pose.head.tip = 0.1 * joy;
};
