import { bend, type Pose, type Side } from './pose.ts';

/** He leans back so far at the beginning, and so much more when it is stretched most. */
const LEANS = { first: 0.18, more: 0.3 };
/** Shortly before it comes off he trembles. */
const TREMBLES = { after: 0.6, far: 0.035 };

/** One leg pushes against the ground in front of him and slips away. */
function push(side: Side, phase: number, lean: number): void {
  const ahead = Math.sin(phase);
  const lifts = Math.max(0, -Math.cos(phase)) ** 1.5;
  side.thigh = 0.4 - lean + 0.5 * ahead;
  side.apart = 0;
  side.knee = 0.25 + 0.9 * lifts;
  side.toe = -0.25 + 0.3 * ahead;
  side.arm = Math.PI / 2 - lean * 0.3;
  side.out = -0.12;
  side.twist = 0;
  side.elbow = 0.1;
  side.palm = 1.2;
  side.fingers = 1.4;
}

/** Holds something with both hands and pulls backwards with all his weight. */
export function tug(pose: Pose, phase: number, stretch: number): void {
  const lean = LEANS.first + LEANS.more * stretch;
  const effort = Math.max(0, stretch - TREMBLES.after) / (1 - TREMBLES.after);
  const shakes = Math.sin(phase * 7) * TREMBLES.far * effort;
  const swing = Math.sin(phase);
  pose.body.high = -0.02 - 0.025 * stretch + 0.015 * Math.cos(2 * phase);
  pose.body.pack = 0.15 * stretch;
  bend(pose.hips, -lean, 0.1 * swing, 0.06 * swing + shakes);
  bend(pose.chest, -0.06 - 0.12 * stretch, -0.1 * swing, -0.08 * swing);
  // With all his strength he throws his head back.
  bend(pose.head, lean * 0.6 - 0.7 * effort, 0, 0.1 * swing + shakes);
  push(pose.left, phase, lean);
  push(pose.right, phase + Math.PI, lean);
}

const SITS = { low: -0.27, lean: -0.42 };
/** He shakes his head as if he cannot believe it. */
const WONDERS = { after: 26, haste: 0.38, far: 0.3 };

function sprawl(side: Side, kicks: number): void {
  side.thigh = 1.1 + 0.6 * kicks;
  side.apart = 0;
  side.knee = 0.35;
  side.toe = -0.2;
  side.arm = -0.75 + 2.6 * kicks;
  side.out = 0.5 + 0.35 * kicks;
  side.twist = 0;
  side.elbow = 0.1;
  side.palm = 0;
  side.fingers = 0;
}

/** Flies backwards with his arms and legs in the air, lands on his bottom and sits there. */
export function tumble(pose: Pose, steps: number): void {
  const kicks = Math.max(0, 1 - steps / 24);
  const bounce =
    steps > 22 ? Math.exp(-(steps - 22) / 6) * Math.abs(Math.sin((steps - 22) * 0.4)) : 0;
  pose.body.high = SITS.low + 0.08 * bounce;
  pose.body.pack = 0.3 * kicks;
  bend(pose.hips, SITS.lean - 0.3 * kicks, 0, 0);
  bend(pose.chest, 0.2, 0, 0);
  const isAwake = steps > WONDERS.after;
  const shakes = isAwake ? Math.sin((steps - WONDERS.after) * WONDERS.haste) * WONDERS.far : 0;
  bend(pose.head, 0.15 - 0.45 * kicks, shakes, 0);
  sprawl(pose.left, kicks);
  sprawl(pose.right, kicks);
}
