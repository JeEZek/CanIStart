import { type Climb, UNTIL } from '../../../core/climb.ts';
import { smooth } from '../../../core/curves.ts';
import type { Walker } from '../../../core/walk.ts';
import { stand } from '../moves.ts';
import { bend, createPose, mixPose, type Pose } from '../pose.ts';
import { both } from './both.ts';
import type { ShowDeed } from './index.ts';

/** As the model is built: how high his hips are, from there to his shoulders, and both halves of an arm with its hand. */
const HIPS = 0.345;
const BACK = { chest: 0.075, shoulders: 0.14 };
const ARM = { upper: 0.134, lower: 0.194 };
const HAND = { out: 0.12, twist: 0, palm: -1.5, fingers: 1.2 };

/** So far he leans when he lies on the edge. */
const LIES = 1.2;

const inside = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, value));

/** Bends his arms so that both hands are so far before his feet and so high above them, however he leans. */
function hold(pose: Pose, before: number, high: number): void {
  const { upper, lower } = ARM;
  const { lean } = pose.hips;
  const leans = lean + pose.chest.lean;
  const x = before - BACK.chest * Math.sin(lean) - BACK.shoulders * Math.sin(leans);
  const top =
    HIPS + pose.body.high + BACK.chest * Math.cos(lean) + BACK.shoulders * Math.cos(leans);
  const y = high - top;
  const far = inside(Math.hypot(x, y), lower - upper + 0.02, upper + lower);
  const corner = (near: number, one: number, other: number) =>
    Math.acos(inside((one ** 2 + other ** 2 - near ** 2) / (2 * one * other), -1, 1));
  const elbow = Math.PI - corner(far, upper, lower);
  const way = Math.atan2(x, -y);
  // Straight up is half a turn forward, never half a turn back.
  const up = way < -Math.PI / 2 ? way + Math.PI * 2 : way;
  both(pose, { ...HAND, arm: up - corner(lower, upper, far) + leans, elbow });
}

/** How far the edge is before his feet, how high above them, and how steep it goes up behind it. */
function seeEdge({ x, y, z }: Walker, { edge, goal }: Climb) {
  const [wayX, wayZ] = [goal.x - edge.x, goal.z - edge.z];
  const far = Math.hypot(wayX, wayZ);
  const before = ((edge.x - x) * wayX + (edge.z - z) * wayZ) / far;
  return { before, high: edge.y - y, steep: Math.atan2(goal.y - edge.y, far) };
}

/** Hangs on long arms. His legs swing below him like a bell and kick. */
function dangle(pose: Pose, seconds: number): void {
  const swings = Math.sin(seconds * 15);
  const kicks = Math.sin(seconds * 27);
  pose.body.high = 0;
  pose.body.pack = 0.25 * Math.abs(kicks);
  bend(pose.hips, -0.1, 0, 0.42 * swings);
  bend(pose.chest, 0, 0, -0.42 * swings);
  bend(pose.head, -0.45, 0, 0.15 * kicks);
  both(pose, { toe: 0.5 });
  pose.left.thigh = 0.55 + 0.9 * kicks;
  pose.right.thigh = 0.55 - 0.9 * kicks;
  pose.left.knee = 0.9 - 0.6 * kicks;
  pose.right.knee = 0.9 + 0.6 * kicks;
}

/** Runs up the wall. */
function pull(pose: Pose, seconds: number): void {
  const runs = Math.sin(seconds * 34);
  pose.body.high = 0;
  pose.body.pack = 0.15;
  bend(pose.hips, 0.3, 0, 0.1 * runs);
  bend(pose.chest, 0.15, 0, -0.1 * runs);
  bend(pose.head, -0.35, 0, 0);
  both(pose, { toe: 0.2 });
  pose.left.thigh = 1 + 0.9 * runs;
  pose.right.thigh = 1 - 0.9 * runs;
  pose.left.knee = 1.4 - 0.5 * runs;
  pose.right.knee = 1.4 + 0.5 * runs;
}

/** Lies over the edge like a towel, and his legs kick in the air. */
function lie(pose: Pose, seconds: number, steep: number): void {
  const kicks = Math.sin(seconds * 34);
  pose.body.high = 0.02;
  pose.body.pack = 0.4;
  bend(pose.hips, LIES - steep, 0, 0);
  bend(pose.chest, 0.15, 0, 0);
  bend(pose.head, -0.7, 0, 0);
  both(pose, { toe: 0.7 });
  pose.left.thigh = -0.3 + 0.55 * kicks;
  pose.right.thigh = -0.3 - 0.55 * kicks;
  pose.left.knee = 0.35 - 0.3 * kicks;
  pose.right.knee = 0.35 + 0.3 * kicks;
}

/** Pushes himself up with both hands: one knee comes up to the chest, then the other leg follows. */
function rise(pose: Pose, part: number, steep: number): void {
  const leans = LIES - steep;
  // The first knee is up at 0.42 and then this leg stretches. The other one does the same, only later and faster.
  const [first, second] = [smooth(part / 0.42), smooth((part - 0.28) / 0.4)];
  const [stands, follows] = [smooth((part - 0.42) / 0.58), smooth((part - 0.66) / 0.34)];
  const still = 1 - smooth(part);
  pose.body.high = 0.02 * still;
  pose.body.pack = 0.25 * still;
  bend(pose.hips, leans * still, 0, 0);
  bend(pose.chest, 0.15 + 0.2 * still, 0, 0);
  bend(pose.head, -0.55 * still, 0, 0);
  both(pose, { toe: 0.5 * still });
  pose.left.thigh = (-0.3 + 2.2 * first) * (1 - stands);
  pose.left.knee = (0.35 + 1.75 * first) * (1 - stands);
  pose.right.thigh = (-0.3 + 1.6 * second) * (1 - follows);
  pose.right.knee = (0.5 + 1.2 * second) * (1 - follows);
}

const other = createPose();
/** So long he changes from hanging to pulling, and to lying. He begins with that shortly before he is up. */
const CHANGES = { pulls: 0.1, lies: 0.14, sooner: 0.12 };
/** From here on his hands leave the edge and he stands. */
const STANDS_UP = 0.45;

/** Pulls himself up over an edge. `part` says how much of it is done, from 0 to 1. */
export const climbs: ShowDeed = (pose, { walker, part }, seconds) => {
  const { climb } = walker;
  if (!climb) return stand(pose, seconds);
  const { before, high, steep } = seeEdge(walker, climb);
  if (part > UNTIL.lies) {
    const risen = (part - UNTIL.lies) / (1 - UNTIL.lies);
    rise(pose, risen, steep);
    hold(pose, before, high);
    stand(other, seconds);
    mixPose(pose, other, smooth((risen - STANDS_UP) / (1 - STANDS_UP)));
    return;
  }
  dangle(pose, seconds);
  pull(other, seconds);
  mixPose(pose, other, smooth((part - UNTIL.dangles) / CHANGES.pulls));
  lie(other, seconds, steep);
  mixPose(pose, other, smooth((part - UNTIL.pulls + CHANGES.sooner) / CHANGES.lies));
  hold(pose, before, high);
};
