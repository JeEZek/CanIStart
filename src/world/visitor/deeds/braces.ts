import { stand } from '../moves.ts';
import { bend } from '../pose.ts';
import { both } from './both.ts';
import type { ShowDeed } from './index.ts';

/** Leans far into the wind with his arms before his face, and his hair flies behind him. `part` says how strong the wind is. */
export const braces: ShowDeed = (pose, { part }, seconds) => {
  stand(pose, seconds);
  const flutters = Math.sin(seconds * 34) * part;
  pose.body.high = -0.07 * part;
  pose.body.pack = 0.6 * part + 0.1 * flutters;
  bend(pose.hips, 0.62 * part, 0, 0.05 * flutters);
  bend(pose.head, 0.3 * part, 0, 0.05 * flutters);
  both(pose, { arm: 1.9 * part, out: -0.1 * part, twist: 0, elbow: 1.3 * part, fingers: 0 });
  both(pose, { apart: 0.15 * part, toe: 0 });
  pose.left.thigh = 1.15 * part;
  pose.left.knee = 0.75 * part;
  pose.right.thigh = -0.1 * part;
  pose.right.knee = 0.1 * part;
  pose.fright.rises = Math.min(1, part * 1.5);
  pose.fright.blown = 1.25 + 0.16 * flutters;
  pose.fright.stares = part > 0.4 ? 1 : 0;
};
