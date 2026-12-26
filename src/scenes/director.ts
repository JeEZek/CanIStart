import { MathUtils, type PerspectiveCamera, type Vector3 } from 'three/webgpu';
import { STEP_SECONDS } from '../core/steps.ts';
import { RUN_SPEED, type Walker } from '../core/walk.ts';
import { createCameraMan, follow, type Shot, shot } from '../world/camera.ts';
import { HALF, isInside } from '../world/map.ts';

/** A little behind the visitor, seen from him. It looks a little higher than his head, because the sky is worth it. */
const BEHIND = shot([0, 4.6, 9], [0, 1.6, -2]);
/** Which part of the way the camera goes in one step. */
const HASTE = 0.07;

/** Closer to a painted wall one would look along it, and it would fill half of the picture. */
const FROM_WALL = 6;
/** So far beside the middle of the picture he may be, 1 is its edge. */
const ASIDE = 0.55;

/** Slower than this he does not get on, whatever he wishes. */
const STUCK = RUN_SPEED * STEP_SECONDS * 0.1;

interface Director {
  /** Where the camera is now. */
  readonly eye: Vector3;
  /** How far a painted wall pushes the visitor out of the middle of the picture: 1 is its right edge, -1 its left one. */
  readonly aside: number;
  step(walker: Walker): void;
  draw(share: number): void;
}

/** Knows what the camera shows. If it is calm it does not hurry ahead of the visitor. */
export function createDirector(
  camera: PerspectiveCamera,
  isCalm: boolean,
  start: Walker,
): Director {
  const here = shot([0, 0, 0], [0, 0, 0]);
  const cameraMan = createCameraMan(camera, follow(BEHIND, start, 0, here));
  const lead = isCalm ? 0 : 1;
  let beforeX = 0;
  let beforeZ = 0;
  let aside = 0;
  /** Whoever runs against a wall does not get on, so the camera must not hurry ahead of him. */
  function getsOn(walker: Walker): Walker {
    const speedX = Math.abs(walker.x - beforeX) < STUCK ? 0 : walker.speedX;
    const speedZ = Math.abs(walker.z - beforeZ) < STUCK ? 0 : walker.speedZ;
    beforeX = walker.x;
    beforeZ = walker.z;
    return { ...walker, speedX, speedZ };
  }
  /** Goes along with him, but not close to the walls on both sides. */
  function goAlong(walker: Walker): Shot {
    const to = follow(BEHIND, walker, lead, here);
    aside = 0;
    if (!isInside(walker.x, walker.z)) return to;
    const { aspect, fov } = camera;
    const wide = Math.tan((fov / 2) * MathUtils.DEG2RAD) * aspect * BEHIND.eye.z;
    const tooFar = Math.max(0, Math.abs(to.eye.x) - (HALF - FROM_WALL));
    aside = Math.sign(to.eye.x) * Math.min(tooFar / wide, ASIDE);
    to.eye.x -= aside * wide;
    to.target.x -= aside * wide;
    return to;
  }
  return {
    eye: cameraMan.eye,
    get aside() {
      return aside;
    },
    step(walker) {
      cameraMan.step(goAlong(getsOn(walker)), HASTE);
    },
    draw: cameraMan.draw,
  };
}
