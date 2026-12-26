import { type Color, type Matrix4, Quaternion, Vector3 } from 'three/webgpu';

/** A fallen tree lies on its crown: its top touches the ground and its foot hangs a little above it. */
const LYING = 1.62;
const LIFT = 0.5;

/** One tree of the forest and what happens to it. */
export interface Tree {
  readonly at: Vector3;
  readonly turn: Quaternion;
  readonly size: number;
  /** Some are slender, some are stout. */
  readonly wide: number;
  readonly colour: Color;
  /** How far it is from the robot. */
  readonly distance: number;
  /** How far the wave has let it grow, 1 is its full size. */
  share: number;
  height: number;
  /** From 0, it stands, to 1, it lies. It turns around this axis at its foot. */
  lean: number;
  readonly axis: Vector3;
}

const foot = new Vector3();
const scale = new Vector3();
const turned = new Quaternion();

/** Where a tree is in this moment. */
export function pose(tree: Tree, place: Matrix4): Matrix4 {
  const now = tree.size * tree.share;
  // Whatever lies hides nobody, so a lowered tree gets its full height while it falls.
  const high = now * (tree.height + (1 - tree.height) * tree.lean);
  foot.copy(tree.at).y += tree.lean * LIFT * now;
  turned.setFromAxisAngle(tree.axis, tree.lean * LYING).multiply(tree.turn);
  return place.compose(foot, turned, scale.set(now * tree.wide, high, now * tree.wide));
}
