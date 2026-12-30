import { stand } from '../moves.ts';
import { both } from './both.ts';
import type { ShowDeed } from './index.ts';

/** Somebody has thrown him: arms and legs go in all directions. `part` counts his turns in the air. */
export const flies: ShowDeed = (pose, { part }, seconds) => {
  stand(pose, seconds);
  const kicks = Math.sin(seconds * 24);
  both(pose, { out: 0.8, twist: 0, elbow: 0.25, fingers: 0 });
  Object.assign(pose.left, { arm: 2.3 + 0.4 * kicks, thigh: 0.7 + 0.5 * kicks, knee: 0.7 });
  Object.assign(pose.right, { arm: 2.3 - 0.4 * kicks, thigh: 0.7 - 0.5 * kicks, knee: 0.7 });
  pose.body.pack = 0.5;
  // From -half to half a turn, so that he does not spin back afterwards.
  pose.hips.lean = (part - Math.round(part)) * Math.PI * 2;
};
