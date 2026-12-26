import { type Color, Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { closer } from '../../core/curves.ts';
import type { Walker } from '../../core/walk.ts';

/** A fallen tree lies on its crown: its top touches the ground and its foot hangs a little above it. */
const LYING = 1.62;
const LIFT = 0.5;
/** A tree in the way of the camera ducks: it gets as small as a seedling between the grass. */
const DUCKS = 0.88;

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
  /** How far it is from the robot. */
  readonly distance: number;
  /** How far the wave has let it grow, 1 is its full size. */
  share: number;
  /** From 0, it stands, to 1, it lies. It turns around this axis at its foot. */
  lean: number;
  readonly axis: Vector3;
  /** From 0 to 1, how much it ducks. */
  duck: number;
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
  tree.duck = closer(tree.duck, isInTheWay ? 1 : 0);
}

const scale = new Vector3();
const turned = new Quaternion();

/** `windX` and `windZ` say how far the wind bends a tree. */
export function pose(tree: Tree, windX: number, windZ: number, out: Pose): Pose {
  // Who lies hides nobody, so a tree that ducks gets its full size while it falls.
  const now = tree.size * tree.share * (1 - DUCKS * tree.duck * (1 - tree.lean));
  out.foot.copy(tree.at).y += tree.lean * LIFT * now;
  turned.setFromAxisAngle(tree.axis, tree.lean * LYING);
  out.up.set(0, now, 0).applyQuaternion(turned);
  out.wide = now * tree.wide;
  turned.multiply(tree.turned);
  out.place.compose(out.foot, turned, scale.set(out.wide, now, out.wide));
  const stands = now * (1 - tree.lean);
  out.bowX = windX * stands;
  out.bowZ = windZ * stands;
  return out;
}
