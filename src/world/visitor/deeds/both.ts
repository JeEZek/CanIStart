import type { Pose, Side } from '../pose.ts';

/** Sets the same joints on both sides, the others stay as they are. */
export function both({ left, right }: Pose, joints: Partial<Side>): void {
  Object.assign(left, joints);
  Object.assign(right, joints);
}
