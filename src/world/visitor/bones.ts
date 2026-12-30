import type { Object3D } from 'three/webgpu';
import type { Figure } from '../models/figure.ts';
import type { Bend, Pose, Side } from './pose.ts';

const LIMBS = ['thigh', 'shin', 'foot', 'arm', 'fore', 'hand', 'fingers'] as const;

const turnBend = ({ rotation }: Object3D, { lean, turn, tip }: Bend) =>
  rotation.set(lean, turn, -tip);

/** The arm and the leg on one side. `of` is 1 on his left and -1 on his right. */
function createLimbs(figure: Figure, name: 'L' | 'R', of: 1 | -1): (side: Side) => void {
  const bones = figure.bones(LIMBS.map((limb) => `${limb}${name}` as const));
  const [thigh, shin, foot] = [bones[`thigh${name}`], bones[`shin${name}`], bones[`foot${name}`]];
  const [arm, fore] = [bones[`arm${name}`], bones[`fore${name}`]];
  const [hand, fingers] = [bones[`hand${name}`], bones[`fingers${name}`]];
  // First the arm turns around itself, then it goes out, then forward.
  arm.rotation.order = 'XZY';
  return (side) => {
    thigh.rotation.set(-side.thigh, 0, side.apart * of);
    shin.rotation.x = side.knee;
    foot.rotation.x = side.toe;
    arm.rotation.set(-side.arm, side.twist * of, side.out * of);
    fore.rotation.x = -side.elbow;
    hand.rotation.y = side.palm * of;
    fingers.rotation.z = -side.fingers * of;
  };
}

/** Puts a pose on the bones of the visitor. */
export function createBones(figure: Figure): (pose: Pose) => void {
  const { hips, chest, head, pack } = figure.bones(['hips', 'chest', 'head', 'pack']);
  const left = createLimbs(figure, 'L', 1);
  const right = createLimbs(figure, 'R', -1);
  const stands = hips.position.y;
  return (pose) => {
    hips.position.y = stands + pose.body.high;
    pack.rotation.x = pose.body.pack;
    turnBend(hips, pose.hips);
    turnBend(chest, pose.chest);
    turnBend(head, pose.head);
    left(pose.left);
    right(pose.right);
  };
}
