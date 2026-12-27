import { type Color, Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { closer } from '../../core/curves.ts';
import type { Walker } from '../../core/walk.ts';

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

/** So far beside the line from the visitor to the camera a tree still hides him. */
const ASIDE = 1.7;
/** From a little behind him to a little behind the camera, 1 is the whole way between them. */
const HIDES = { from: -0.14, to: 1.15 };

/** One step: a tree between the camera and the visitor ducks, all others stand up again. */
export function duck(
  tree: Tree,
  eye: Pick<Vector3, 'x' | 'z'>,
  person: Pick<Walker, 'x' | 'z'>,
): void {
  const toEyeX = eye.x - person.x;
  const toEyeZ = eye.z - person.z;
  const long = Math.hypot(toEyeX, toEyeZ) || 1;
  const x = tree.at.x - person.x;
  const z = tree.at.z - person.z;
  const part = (x * toEyeX + z * toEyeZ) / long ** 2;
  const aside = (x * toEyeZ - z * toEyeX) / long;
  const isInTheWay = part > HIDES.from && part < HIDES.to && Math.abs(aside) < ASIDE;
  if (isInTheWay) {
    // It bows away from the visitor, also when he goes over to its other side.
    const side = aside < 0 ? -1 : 1;
    tree.sideX = closer(tree.sideX, (side * toEyeZ) / long);
    tree.sideZ = closer(tree.sideZ, (-side * toEyeX) / long);
  }
  tree.duck = closer(tree.duck, isInTheWay ? 1 : 0);
}

const scale = new Vector3();
const turned = new Quaternion();

/** `windX` and `windZ` say how far the wind bends a tree. */
export function pose(tree: Tree, windX: number, windZ: number, out: Pose): Pose {
  // Who lies hides nobody, so a tree that ducks gets its full size while it falls.
  const low = tree.duck * (1 - tree.lean);
  const now = tree.size * tree.share * (1 - DUCKS * low);
  out.foot.copy(tree.at).y += tree.lean * LIFT * now;
  turned.setFromAxisAngle(tree.axis, tree.lean * LYING).multiply(tree.turn);
  scale.set(now * tree.wide, now, now * tree.wide);
  out.place.compose(out.foot, turned, scale);
  const bow = (BOWS * low) / (TALL * now || 1);
  const stands = 1 - tree.lean;
  out.bowX = tree.sideX * bow + windX * stands;
  out.bowZ = tree.sideZ * bow + windZ * stands;
  return out;
}
