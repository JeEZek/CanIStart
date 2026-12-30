import { run, STEP_LENGTH } from '../moves.ts';
import { both } from './both.ts';
import type { ShowDeed } from './index.ts';

/** How high his hips are when he stands. The more he leans, the nearer to the ground they come. */
const HIPS = 0.34;
/** However much he leans, his arms point forward and a little up. */
const ARMS = 1.72;

/** Leans against something with both hands and stretched arms, and runs. `part` says how heavy it is right now. */
export const pushes: ShowDeed = (pose, { walker, part }, seconds) => {
  run(pose, (walker.way / STEP_LENGTH) * Math.PI);
  const lean = 0.4 + 0.42 * part;
  const shakes = 0.035 * Math.sin(seconds * 47) * part;
  pose.body.high += HIPS * (Math.cos(lean) - 1);
  pose.hips.lean = lean + shakes;
  pose.chest.turn *= 0.2;
  // With all his strength he pulls his head in.
  pose.head.lean = 0.3 * part - 0.45;
  pose.head.tip = 0.12 * part + shakes;
  both(pose, { arm: ARMS + lean, out: 0.04, twist: 0, palm: 1.2, fingers: 0.2 });
  both(pose, { elbow: 0.35 * (1 - part) });
};
