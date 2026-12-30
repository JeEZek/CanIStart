import { stand } from '../moves.ts';
import { bend } from '../pose.ts';
import { both } from './both.ts';
import type { ShowDeed } from './index.ts';

/** His small steps: so many radians in a second, so high, and so soon after he has begun to move. */
const STAGGERS = { pace: 24, high: 0.75, soon: 3 };

/** Something comes down on him. At `part` 0 he looks up at it with the rope in his hands, at 1 he holds his arms against it. */
export const cowers: ShowDeed = (pose, { part, walker }, seconds) => {
  stand(pose, seconds);
  const fear = Math.min(1, Math.max(0, part * 2 - 0.5));
  const shakes = 0.06 * Math.sin(seconds * 39) * fear;
  pose.body.high = -0.05 * fear;
  bend(pose.hips, -0.1 - 0.12 * fear, 0, shakes * 0.4);
  bend(pose.head, -0.35 - 0.3 * Math.min(1, part * 3), 0, shakes);
  both(pose, {
    arm: 0.9 + 1.7 * fear,
    twist: 0,
    elbow: 0.9 - 0.7 * fear,
    palm: 1.4,
    fingers: 1.2 - 1.2 * fear,
  });
  both(pose, { thigh: 0.45 * fear, knee: 0.75 * fear, toe: -0.3 * fear, apart: 0.16 * fear });
  // While he staggers somewhere he makes small quick steps, and never takes his eyes off it.
  const staggers = Math.min(1, Math.hypot(walker.speedX, walker.speedZ) * STAGGERS.soon);
  const step = Math.sin(seconds * STAGGERS.pace);
  for (const [side, lifts] of [
    [pose.left, Math.max(0, step)],
    [pose.right, Math.max(0, -step)],
  ] as const) {
    side.thigh += STAGGERS.high * lifts * staggers;
    side.knee += STAGGERS.high * 1.6 * lifts * staggers;
  }
  pose.body.high += 0.03 * Math.abs(step) * staggers;
  pose.hips.tip += 0.07 * step * staggers;
  pose.left.out = 0.05 + 0.35 * fear + shakes;
  pose.right.out = 0.05 + 0.35 * fear - shakes;
  pose.fright.rises = 0.6 * Math.max(0, part * 3 - 2);
  pose.fright.stares = part > 0.55 ? 1 : 0;
};
