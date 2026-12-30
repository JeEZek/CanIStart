import { tug } from '../struggle.ts';
import type { ShowDeed } from './index.ts';

/** One small step backwards is so long. */
const STEP = 0.5;

/** Hangs on a tight rope with all his weight, and his shoes slip. `part` says how far he leans back. */
export const tugs: ShowDeed = (pose, { part, walker }) => {
  tug(pose, (walker.way / STEP) * Math.PI, part);
  pose.hips.lean -= 0.16 * part;
  pose.left.thigh += 0.16 * part;
  pose.right.thigh += 0.16 * part;
};
