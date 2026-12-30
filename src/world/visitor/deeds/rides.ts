import { stand } from '../moves.ts';
import { both } from './both.ts';
import type { ShowDeed } from './index.ts';

/**
 * As on a scooter: he holds on with both hands, one foot stands and the other leg flies far behind him.
 * `part` from -1 to 1 says how much he leans into a bend, plus is to his right.
 */
export const rides: ShowDeed = (pose, { part }, seconds) => {
  stand(pose, seconds);
  const wind = Math.sin(seconds * 21);
  both(pose, { arm: 1.75, out: 0.1, twist: 0, elbow: 0.45, palm: 1.2, fingers: 1.4 });
  Object.assign(pose.left, { thigh: 0.72, knee: 0.42 });
  Object.assign(pose.right, { thigh: -1 + 0.08 * wind, knee: 0.15 + 0.1 * wind, toe: 0.7 });
  pose.body.high = -0.035;
  pose.body.pack = 0.75 + 0.12 * wind;
  pose.hips.lean = 0.52;
  pose.hips.tip = 0.35 * part;
  pose.chest.lean = 0.1;
  pose.head.lean = -0.5;
  pose.head.turn = -0.5;
};
