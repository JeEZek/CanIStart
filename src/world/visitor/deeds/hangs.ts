import { RUN_SPEED } from '../../../core/walk.ts';
import { stand } from '../moves.ts';
import { both } from './both.ts';
import type { ShowDeed } from './index.ts';

/** At the end of a high swing his whole body is turned so far, in line with the rope. */
const SWINGS = 1.32;

/**
 * Hangs on something with both hands above his head and looks along the way of the swing. `part` goes from -1 to 1:
 * behind him his legs are bent, on the way down they stay behind, and at the front end they fly up.
 */
export const hangs: ShowDeed = (pose, { part, walker }, seconds) => {
  stand(pose, seconds);
  const { speedX, speedZ, turn } = walker;
  const ahead = (speedX * Math.sin(turn) + speedZ * Math.cos(turn)) / RUN_SPEED;
  const paddles = 0.16 * Math.sin(seconds * 9);
  both(pose, { arm: Math.PI - 0.1, out: 0.05, twist: 0, elbow: 0.12, fingers: 1.5, toe: 0.45 });
  const thigh = 0.3 + 1.05 * part - 0.45 * ahead;
  const knee = Math.max(0.08, 0.5 - 0.55 * part + 0.25 * ahead);
  pose.left.thigh = thigh + 0.2 + paddles;
  pose.right.thigh = thigh - 0.2 - paddles;
  pose.left.knee = knee;
  pose.right.knee = knee + 0.25;
  pose.hips.lean = -SWINGS * part;
  pose.chest.lean = 0.12 * part;
  pose.head.lean = -0.1 - 0.25 * part;
  pose.body.pack = 0.25 * Math.abs(ahead);
};
