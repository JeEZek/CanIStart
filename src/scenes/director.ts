import { MathUtils, type PerspectiveCamera, type Vector3 } from 'three/webgpu';
import { STEP_SECONDS } from '../core/steps.ts';
import { RUN_SPEED, type Walker } from '../core/walk.ts';
import { createCameraMan, follow, type Shot, shot } from '../world/camera.ts';
import { HALF, heightAt, isInside, ROBOT } from '../world/map.ts';
import type { Chapter, Story } from './story.ts';

/** Close to the robot, below him there is room for the question. */
const FEET = heightAt(ROBOT.x, ROBOT.z);
const NEAR = shot([ROBOT.x - 0.7, FEET + 1.5, ROBOT.z + 5.4], [ROBOT.x, FEET - 0.16, ROBOT.z]);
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
  step(story: Story, walker: Walker): void;
  draw(share: number): void;
}

/**
 * Knows what the camera shows in every chapter.
 * If it is calm it never flies, it cuts from one shot to the next and does not hurry ahead of the visitor.
 */
export function createDirector(camera: PerspectiveCamera, isCalm: boolean): Director {
  const cameraMan = createCameraMan(camera, NEAR);
  const here = shot([0, 0, 0], [0, 0, 0]);
  const lead = isCalm ? 0 : 1;
  let chapter: Chapter = 'asks';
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
    step(story, visitor) {
      const walker = getsOn(visitor);
      const isNew = story.chapter !== chapter;
      chapter = story.chapter;
      const to = chapter === 'runs' ? goAlong(walker) : NEAR;
      if (isCalm && isNew) cameraMan.cut(to);
      else cameraMan.step(to, HASTE);
    },
    draw: cameraMan.draw,
  };
}
