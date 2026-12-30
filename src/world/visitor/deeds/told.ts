import { type Bend, createPose, mixPose, type Pose, type Side } from '../pose.ts';

/** A pose in a few numbers. `both` is for both sides, and whatever is not told stays straight. */
interface Told {
  readonly body?: Partial<Pose['body']>;
  readonly hips?: Partial<Bend>;
  readonly chest?: Partial<Bend>;
  readonly head?: Partial<Bend>;
  readonly both?: Partial<Side>;
  readonly left?: Partial<Side>;
  readonly right?: Partial<Side>;
}

const STRAIGHT = createPose();

/** Sets every joint of a pose. */
export function tell(pose: Pose, { body, hips, chest, head, both, left, right }: Told): Pose {
  mixPose(pose, STRAIGHT, 1);
  Object.assign(pose.body, body);
  Object.assign(pose.hips, hips);
  Object.assign(pose.chest, chest);
  Object.assign(pose.head, head);
  Object.assign(pose.left, both, left);
  Object.assign(pose.right, both, right);
  return pose;
}

export const told = (how: Told): Pose => tell(createPose(), how);
