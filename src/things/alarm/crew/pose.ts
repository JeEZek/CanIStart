import { Quaternion, Vector3 } from 'three/webgpu';
import { smooth } from '../../../core/curves.ts';

/** All angles are in radians. With 0 everywhere he stands straight, and his arms and legs hang down. Forward and outwards are positive. */
const createSide = () => ({
  arm: 0,
  out: 0,
  thigh: 0,
  knee: 0,
  /** The tip of the shoe goes down. */
  foot: 0,
});
export type Side = ReturnType<typeof createSide>;

/** Heights of a fireman in the file, and how long the two parts of his legs are. */
export const LEG = { hip: 0.484, ankle: 0.0915, thigh: 0.199, shin: 0.1935 };

export const createPose = () => ({
  /** Where his hips are, and how his whole body is turned around them. */
  hips: new Vector3(0, LEG.hip, 0),
  turned: new Quaternion(),
  head: { nod: 0, look: 0, tilt: 0 },
  left: createSide(),
  right: createSide(),
});
export type Pose = ReturnType<typeof createPose>;

/** What a pose has to know about a fireman. */
export interface Moment {
  /** Where he is, `y` is the ground there. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly turn: number;
  readonly way: number;
  /** How fast he is, as a part of his running. */
  readonly speed: number;
  /** How long he has been doing it, and the time of the game, in seconds. */
  readonly age: number;
  readonly now: number;
}
/** Every pose only says what is different from somebody who stands there and breathes. */
export type Show = (pose: Pose, moment: Moment) => void;

/** Sets the same joints on both sides, the others stay as they are. */
export function both({ left, right }: Pose, joints: Partial<Side>): void {
  Object.assign(left, joints);
  Object.assign(right, joints);
}

/** He stands straight and breathes. */
export function rest(pose: Pose, breath: number): void {
  Object.assign(pose.head, { nod: -0.03 * breath, look: 0, tilt: 0 });
  both(pose, { arm: 0.05 + 0.03 * breath, out: 0.12, thigh: 0, knee: 0, foot: 0 });
}

function mixPart<Joint extends string>(
  out: Record<Joint, number>,
  to: Readonly<Record<Joint, number>>,
  share: number,
): void {
  for (const joint in out) out[joint] += (to[joint] - out[joint]) * share;
}

/** Brings a pose closer to another one: 0 leaves it as it is, 1 makes both equal. */
export function mixPose(out: Pose, to: Pose, share: number): void {
  out.hips.lerp(to.hips, share);
  out.turned.slerp(to.turned, share);
  mixPart(out.head, to.head, share);
  mixPart(out.left, to.left, share);
  mixPart(out.right, to.right, share);
}

/** Softly from 0 to 1 while a value goes from one number to another one. */
export const between = (from: number, to: number, value: number): number =>
  smooth((value - from) / (to - from));

export const UP = new Vector3(0, 1, 0);
const LEANS = new Vector3(1, 0, 0);
const TIPS = new Vector3(0, 0, 1);
const spare = new Quaternion();

export const turnedTo = (turn: number): Quaternion => spare.setFromAxisAngle(UP, turn);
export const leaning = (lean: number): Quaternion => spare.setFromAxisAngle(LEANS, lean);

/** On his feet, his hips so `high` above the ground. His whole body leans ahead and tips over to his right. */
export function upright(
  { turned, hips }: Pose,
  { x, y, z, turn }: Moment,
  high: number,
  lean = 0,
  tip = 0,
): void {
  turned.setFromAxisAngle(UP, turn).multiply(leaning(lean));
  turned.multiply(spare.setFromAxisAngle(TIPS, -tip));
  hips.set(x, y + high, z);
}

/** Bends a leg so that its ankle is there, seen from the hip: so far `ahead` of it and `down`. The knee looks ahead. */
export function reach(side: Side, ahead: number, down: number): void {
  const { thigh, shin } = LEG;
  const angle = (cos: number) => Math.acos(Math.max(-1, Math.min(1, cos)));
  const far = Math.min(thigh + shin - 0.002, Math.max(0.1, Math.hypot(ahead, down)));
  const inside = angle((thigh ** 2 + shin ** 2 - far ** 2) / (2 * thigh * shin));
  const above = angle((thigh ** 2 + far ** 2 - shin ** 2) / (2 * thigh * far));
  side.knee = Math.PI - inside;
  side.thigh = Math.atan2(ahead, down) + above;
  side.foot = side.thigh - side.knee;
}

/** Both feet stand where they are while his body leans and his hips go down. `apart` puts the left one ahead. */
export function plant({ left, right }: Pose, high: number, lean: number, apart = 0): void {
  reach(left, apart, high - LEG.ankle);
  reach(right, -apart, high - LEG.ankle);
  left.thigh += lean;
  right.thigh += lean;
}
