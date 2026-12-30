import { smooth } from '../../../core/curves.ts';
import { stand } from '../moves.ts';
import { bend } from '../pose.ts';
import { both } from './both.ts';
import type { ShowDeed } from './index.ts';

/** From `from` to `to` it goes from 0 to 1. */
const between = (part: number, from: number, to: number): number =>
  smooth((part - from) / (to - from));

/** So deep he stands in the hole while he looks out of it. */
const DEEP = 0.2;

/**
 * He looks out of a hole. At `part` 0 his head comes through with both arms up and his hair on end, then his arms sink
 * on the board, he looks to his left and to his right, and at 1 he bends his knees to climb out.
 */
export const peeks: ShowDeed = (pose, { part }, seconds) => {
  stand(pose, seconds);
  const up = 1 - between(part, 0.16, 0.3);
  const out = between(part, 0, 0.05);
  const left = between(part, 0.3, 0.38) - between(part, 0.52, 0.6);
  const right = between(part, 0.54, 0.62) - between(part, 0.78, 0.86);
  const bends = between(part, 0.9, 1);
  const shakes = 0.05 * Math.sin(seconds * 47) * up;
  pose.body.high = -0.55 + (0.55 - DEEP) * out + 0.1 * up * out - 0.14 * bends;
  bend(pose.hips, 0, 0, 0);
  bend(pose.chest, 0.05, 0.25 * (left - right), 0);
  bend(pose.head, -0.12 * up, 1.05 * (left - right), shakes);
  both(pose, { arm: 0, twist: 0, elbow: 0.12 + 0.5 * bends, palm: 1.4, fingers: 0 });
  both(pose, { thigh: 0, knee: 0, toe: 0, apart: 0.05 });
  pose.left.out = 1.42 + 1.35 * up + shakes;
  pose.right.out = 1.42 + 1.35 * up - shakes;
  const blinks = (seconds * 1.9) % 1 > 0.84;
  pose.fright.rises = 1 - between(part, 0.55, 0.95);
  pose.fright.stares = part < 0.86 ? (blinks && part > 0.3 ? 0.12 : 1) : 0;
};
