import { JUMP_SPEED } from '../../core/walk.ts';
import { bend, type Pose, type Side } from './pose.ts';

/** One leap from foot to foot is so long. With this the foot on the ground stands still, and he makes four of them in a second. */
export const STEP_LENGTH = 1.35;
/** On the ground a foot goes back so much faster than in the middle of its way. So he leaps from step to step. */
const PUSHES = 0.8;
/** So high he comes off the ground between two steps. */
const LEAPS = 0.105;

/** One leg and the arm on the same side. `phase` makes one full turn with every two steps. */
function stride(side: Side, phase: number): void {
  // At half of the turn the foot is on the ground, at zero it comes forward in the air.
  const leg = phase - PUSHES * Math.sin(phase);
  const ahead = Math.sin(leg);
  // The knee is bent most when the foot comes forward under the body.
  const lifts = Math.max(0, Math.cos(leg + 0.2)) ** 1.5;
  side.thigh = 0.15 + ahead;
  side.apart = 0;
  side.knee = 0.3 + 1.5 * lifts;
  side.toe = ahead < 0 ? -0.75 * ahead : -0.3 * ahead;
  const swing = Math.sin(phase);
  side.arm = -0.95 * swing;
  side.out = 0.24;
  side.twist = -0.35;
  side.elbow = 1.45 - 0.35 * swing;
  side.palm = 0;
  side.fingers = 1.5;
}

/** Runs. With every step he comes off the ground, and his shoulders turn against his hips. */
export function run(pose: Pose, phase: number): void {
  const swing = Math.sin(phase);
  const roll = Math.cos(phase);
  pose.body.high = LEAPS * swing * swing - 0.012;
  pose.body.pack = 0.12 - 0.12 * Math.cos(2 * phase - 0.9);
  bend(pose.hips, 0.24, -0.18 * swing, 0.06 * roll);
  bend(pose.chest, 0.06, 0.46 * swing, -0.05 * roll);
  bend(pose.head, -0.2, -0.26 * swing, 0);
  stride(pose.left, phase);
  stride(pose.right, phase + Math.PI);
}

function hang(side: Side, sway: number): void {
  side.thigh = side.apart = side.knee = side.toe = side.palm = 0;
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
  pose.fright.rises = pose.fright.blown = pose.fright.stares = 0;
}

/** Scratches his head with the left hand and looks up. */
export function wonder(pose: Pose, seconds: number): void {
  const rubs = Math.sin(seconds * 13) * Math.max(0, Math.sin(seconds * 1.9) + 0.4);
  stand(pose, seconds);
  bend(pose.head, -0.16, -0.12, 0.1 + 0.03 * Math.sin(seconds * 1.1));
  pose.chest.tip = 0.05;
  const { left } = pose;
  left.arm = 4.21;
  left.out = 0.67;
  left.twist = -2.02;
  left.elbow = 1.1 + 0.09 * rubs;
  left.palm = 1.15;
  left.fingers = 0.25 + 0.2 * rubs;
}

/** One leg is high in front when he goes up, and the other one when he falls. */
function float(side: Side, up: number, paddles: number): void {
  side.thigh = 0.35 + 0.6 * up;
  side.apart = 0;
  side.knee = 1.05 + 0.25 * up;
  side.toe = 0.5;
  side.arm = 2.65 + 0.2 * paddles;
  side.out = 0.4;
  side.twist = 0;
  side.elbow = 0.3 + 0.1 * paddles;
  side.palm = 1.4;
  side.fingers = 0;
}

/** In the air: `rise` says how fast he goes up or falls. Both arms are up, and he paddles a little. */
export function fly(pose: Pose, rise: number, seconds: number): void {
  const up = Math.min(1, Math.max(-1, rise / JUMP_SPEED));
  const paddles = Math.sin(seconds * 15);
  pose.body.high = 0;
  pose.body.pack = 0.3 - 0.3 * up;
  bend(pose.hips, 0.1 * up, 0, 0);
  bend(pose.chest, -0.12, 0.05 * paddles, 0);
  bend(pose.head, -0.22 * up, 0, 0);
  float(pose.left, up, paddles);
  float(pose.right, -up, -paddles);
}

function crouch(side: Side, part: number): void {
  side.thigh += 0.8 * part;
  side.knee += 1.5 * part;
  side.toe -= 0.4 * part;
  side.out += 0.5 * part;
}

/** Adds the soft knees after a jump. `part` is 1 when he touches the ground and 0 when he stands again. */
export function land(pose: Pose, part: number): void {
  pose.body.high -= 0.065 * part;
  pose.hips.lean += 0.3 * part;
  crouch(pose.left, part);
  crouch(pose.right, part);
}
