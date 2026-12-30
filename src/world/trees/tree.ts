import { type Color, Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { type Motion, motionOf, type Start } from '../building/motion.ts';

/** A fallen tree lies on its crown: its top touches the ground and its foot hangs a little above it. */
const LYING = 1.62;
const LIFT = 0.5;

/** One tree of the forest and what happens to it. */
export interface Tree {
  readonly at: Vector3;
  /** Its number in `TURNS`. */
  readonly turn: number;
  readonly turned: Quaternion;
  readonly size: number;
  /** Some are slender, some are stout. */
  readonly wide: number;
  readonly colour: Color;
  /** When the arrow plants it. */
  readonly start: Start;
  /** How wide and how tall it has grown, 1 is its full size. */
  share: number;
  tall: number;
  /** From 0, it stands, to 1, it lies. It turns around this axis at its foot. */
  lean: number;
  readonly axis: Vector3;
}

/** Pulls the tree out of the ground. Then it swings a little. */
export function grow(tree: Tree, motion: Motion): void {
  const { wide, tall, leanZ } = motionOf(tree.start, motion);
  tree.share = wide;
  tree.tall = tall;
  tree.lean = leanZ / LYING;
  tree.axis.set(0, 0, 1);
}

/** Where a tree is in this moment. The same one is used again and again. */
export interface Pose {
  readonly place: Matrix4;
  readonly foot: Vector3;
  /** Where one meter of its height goes and how wide one meter of its width is. */
  readonly up: Vector3;
  wide: number;
  /** How much the wind bends it. */
  bowX: number;
  bowZ: number;
}

export const createPose = (): Pose => ({
  place: new Matrix4(),
  foot: new Vector3(),
  up: new Vector3(),
  wide: 1,
  bowX: 0,
  bowZ: 0,
});

const scale = new Vector3();
const turned = new Quaternion();

/** `windX` and `windZ` say how far the wind bends a tree. */
export function pose(tree: Tree, windX: number, windZ: number, out: Pose): Pose {
  const tall = tree.size * tree.tall;
  out.foot.copy(tree.at).y += tree.lean * LIFT * tall;
  turned.setFromAxisAngle(tree.axis, tree.lean * LYING);
  out.up.set(0, tall, 0).applyQuaternion(turned);
  out.wide = tree.size * tree.share * tree.wide;
  turned.multiply(tree.turned);
  out.place.compose(out.foot, turned, scale.set(out.wide, tall, out.wide));
  const stands = tall * (1 - tree.lean);
  out.bowX = windX * stands;
  out.bowZ = windZ * stands;
  return out;
}
