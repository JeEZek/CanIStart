import { type Color, Matrix4, Quaternion, Vector3 } from 'three/webgpu';

/** A fallen tree lies on its crown: its top touches the ground and its foot hangs a little above it. */
const LYING = 1.62;
const LIFT = 0.5;
/** A tree in the way of the camera ducks: it gets smaller and bows. */
const DUCKS = 0.76;
const BOWS = 1;
const TALL = 3.2;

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
  /** From 0, it stands, to 1, it lies. It turns around this axis at its foot. */
  lean: number;
  readonly axis: Vector3;
  /** From 0 to 1, how much it ducks, and to which side. */
  duck: number;
  sideX: number;
  sideZ: number;
}

/** Where a tree is in this moment. The same one is used again and again. */
export interface Pose {
  readonly place: Matrix4;
  readonly foot: Vector3;
  bowX: number;
  bowZ: number;
}

export const createPose = (): Pose => ({
  place: new Matrix4(),
  foot: new Vector3(),
  bowX: 0,
  bowZ: 0,
});

const scale = new Vector3();
const turned = new Quaternion();

/** `windX` and `windZ` say how far the wind bends a tree. */
export function pose(tree: Tree, windX: number, windZ: number, out: Pose): Pose {
  // Who lies hides nobody, so a tree that ducks gets its full size while it falls.
  const duck = tree.duck * (1 - tree.lean);
  const now = tree.size * tree.share * (1 - DUCKS * duck);
  out.foot.copy(tree.at).y += tree.lean * LIFT * now;
  turned.setFromAxisAngle(tree.axis, tree.lean * LYING).multiply(tree.turn);
  scale.set(now * tree.wide, now, now * tree.wide);
  out.place.compose(out.foot, turned, scale);
  const bow = (BOWS * duck) / (TALL * now || 1);
  const stands = 1 - tree.lean;
  out.bowX = tree.sideX * bow + windX * stands;
  out.bowZ = tree.sideZ * bow + windZ * stands;
  return out;
}
