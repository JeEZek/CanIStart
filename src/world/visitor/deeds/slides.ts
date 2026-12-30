import { stand } from '../moves.ts';
import { bend } from '../pose.ts';
import { both } from './both.ts';
import type { ShowDeed } from './index.ts';

/** Slides down on his bottom with his legs in front of him and his arms in the air. */
export const slides: ShowDeed = (pose, _, seconds) => {
  stand(pose, seconds);
  const shakes = Math.sin(seconds * 31);
  const waves = Math.sin(seconds * 13);
  pose.body.high = -0.2 + 0.015 * shakes;
  pose.body.pack = 0.3;
  bend(pose.hips, -0.55, 0, 0.05 * waves);
  bend(pose.chest, 0.1, 0, 0);
  bend(pose.head, 0.25, 0, 0.08 * waves);
  both(pose, { out: 0.55, twist: 0, elbow: 0.25, palm: 1.4, fingers: 0 });
  both(pose, { knee: 0.25, toe: -0.2 });
  pose.left.arm = 2.75 + 0.3 * waves;
  pose.right.arm = 2.75 - 0.3 * waves;
  pose.left.thigh = 1.25 + 0.12 * shakes;
  pose.right.thigh = 1.25 - 0.12 * shakes;
};
