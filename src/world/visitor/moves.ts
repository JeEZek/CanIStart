import { bend, type Pose, type Side } from './pose.ts';

/** One leg and the arm on the same side. `phase` makes one full turn with every two steps. */
function stride(side: Side, phase: number): void {
  const ahead = Math.sin(phase);
  // The knee is bent most when the foot comes forward under the body.
  const lifts = Math.max(0, Math.cos(phase + 0.2)) ** 1.5;
  side.thigh = 0.2 + 0.95 * ahead;
  side.knee = 0.3 + 1.5 * lifts;
  side.toe = ahead < 0 ? -0.75 * ahead : -0.3 * ahead;
  side.arm = -0.95 * ahead;
  side.out = 0.24;
  side.twist = -0.35;
  side.elbow = 1.45 - 0.35 * ahead;
  side.palm = 0;
  side.fingers = 1.5;
}

/** Runs. With every step he comes off the ground a little, and his shoulders turn against his hips. */
export function run(pose: Pose, phase: number): void {
  const swing = Math.sin(phase);
  const roll = Math.cos(phase);
  pose.body.high = 0.075 * swing * swing - 0.012;
  pose.body.pack = 0.12 - 0.12 * Math.cos(2 * phase - 0.9);
  bend(pose.hips, 0.24, -0.18 * swing, 0.06 * roll);
  bend(pose.chest, 0.06, 0.46 * swing, -0.05 * roll);
  bend(pose.head, -0.2, -0.26 * swing, 0);
  stride(pose.left, phase);
  stride(pose.right, phase + Math.PI);
}

function hang(side: Side, sway: number): void {
  side.thigh = side.knee = side.toe = side.palm = 0;
  side.arm = 0.06 + sway;
  side.out = 0.16;
  side.twist = -0.3;
  side.elbow = 0.32 + sway;
  side.fingers = 0.8;
}

/** Stands, breathes and looks around. */
export function stand(pose: Pose, seconds: number): void {
  const breath = Math.sin(seconds * 2.1);
  const sway = Math.sin(seconds * 0.8);
  pose.body.high = 0.003 * breath;
  pose.body.pack = 0.02 * breath;
  bend(pose.hips, 0, 0.05 * sway, 0);
  bend(pose.chest, 0.025 * breath - 0.02, 0.05 * sway, 0.02 * sway);
  bend(pose.head, -0.03 * breath - 0.05, 0.4 * sway * Math.sin(seconds * 0.47), 0.03 * sway);
  hang(pose.left, 0.03 * breath);
  hang(pose.right, 0.03 * breath);
}
