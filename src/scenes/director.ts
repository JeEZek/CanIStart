import { MathUtils, type PerspectiveCamera, Vector3 } from 'three/webgpu';
import { smooth } from '../core/curves.ts';
import { STEP_SECONDS } from '../core/steps.ts';
import { type Circle, RUN_SPEED, type Walker } from '../core/walk.ts';
import { seeHim } from '../shared/seeThrough.ts';
import { between, createCameraMan, follow, type Shot, shot } from '../world/camera.ts';
import {
  FLOOR,
  groundAt,
  HALF,
  heightAt,
  isInside,
  LAST_PLACE,
  ROBOT,
  SQUARE,
} from '../world/map.ts';
import type { Shots } from '../world/set/index.ts';
import { builtPart, type Chapter, isAboutHim, partOf, type Story } from './story.ts';

type Triple = readonly [x: number, y: number, z: number];

/** A shot of somebody, told from his feet. */
function at([x, y, z]: Triple, eye: Triple, target: Triple): Shot {
  const put = (from: Triple): Triple => [x + from[0], y + from[1], z + from[2]];
  return shot(put(eye), put(target));
}

const HOST: Triple = [ROBOT.x, FLOOR, ROBOT.z];
const NEAR = at(HOST, [-0.7, 1.5, 5.4], [0, -0.16, 0]);
/** Close behind him when he has turned around, so that everybody can read the note. */
const NOTE = at(HOST, [0.42, 1.0, 1.75], [0, 0.68, 0]);
/** The visitor on the white floor and the robot, who has just leapt to his right. Below them there is room for the question. */
const OUTSIDE = shot([0.7, 2.6, 8], [0.7, 0.85, 0]);
/** The end begins close to both of them at the front edge of the world. Then the camera rises, first slowly. */
const LAST = at(
  [LAST_PLACE.x, heightAt(LAST_PLACE.x, LAST_PLACE.z), LAST_PLACE.z],
  [2.2, 1.6, 6.6],
  [2.2, 0.5, 0],
);
const RISES_SECONDS = 5;
const HASTE = { nears: 0.06, grows: 0.2, follows: 0.07, rises: 0.022 };

/** Closer to a painted wall one would look along it, and it would fill half of the picture. */
const FROM_WALL = 6;
/** So far beside the middle of the picture he may be, 1 is its edge. */
const ASIDE = 0.55;

/**
 * From the square and from the shore of the lake one sees far. There the camera looks up a little, up to the
 * lighthouse. So many meters around such a place it begins, and so much higher it looks 11 ahead of it.
 */
const VIEWS: readonly Circle[] = [
  { ...SQUARE, radius: 8 },
  { x: 24, z: 10, radius: 7 },
];
const LOOKS_UP = { begins: 7, high: 0.55 };

/** How much of a view there is, from 0 to 1. */
const viewAt = ({ x, z }: Walker): number =>
  Math.max(
    ...VIEWS.map((view) =>
      smooth(1 - (Math.hypot(x - view.x, z - view.z) - view.radius) / LOOKS_UP.begins),
    ),
  );

/** The camera stays so high above the ground, and so high above it runs the line from the visitor to the camera. */
const ABOVE = { eye: 1.8, line: 0.6 };
const PLACES_ON_THE_LINE = [0.15, 0.3, 0.45, 0.6, 0.8];

/** How much higher the camera has to stand, so that no hill is between it and the visitor. */
export function liftOverHill({ x, y, z }: Vector3, person: Walker): number {
  const ground = (atX: number, atZ: number) => (isInside(atX, atZ) ? groundAt(atX, atZ) : FLOOR);
  return PLACES_ON_THE_LINE.reduce(
    (lift, part) => {
      const line = person.y + (y - person.y) * part;
      const under = ground(person.x + (x - person.x) * part, person.z + (z - person.z) * part);
      return Math.max(lift, (under + ABOVE.line - line) / part);
    },
    Math.max(0, ground(x, z) + ABOVE.eye - y),
  );
}

/** So many steps it takes until one sees him through everything, a third of a second. */
const CLEARS_STEPS = 20;

/** Slower than this he does not get on, whatever he wishes. */
const STUCK = RUN_SPEED * STEP_SECONDS * 0.1;

interface Director {
  /** Where the camera is now. */
  readonly eye: Vector3;
  /** How far a painted wall pushes the visitor out of the middle of the picture: 1 is its right edge, -1 its left one. */
  readonly aside: number;
  /** `isAtOnce` does not fly there, it stands there right away. */
  step(story: Story, walker: Walker, isAtOnce?: boolean): void;
  /** `visitor` is where one sees him in this picture. */
  draw(share: number, visitor: Vector3): void;
}

/**
 * Knows what the camera shows in every chapter and on whom its lens is sharp.
 * When it goes along with the visitor, one sees him through everything that hides him.
 * If it is calm it never flies, it cuts from one shot to the next and does not hurry ahead of the visitor.
 */
export function createDirector(
  camera: PerspectiveCamera,
  isCalm: boolean,
  { behind, far, veryFar }: Shots,
): Director {
  const cameraMan = createCameraMan(camera, NEAR);
  const here = shot([0, 0, 0], [0, 0, 0]);
  const lead = isCalm ? 0 : 1;
  /** Whom one looks at: the robot, and as soon as he is there the visitor. */
  const person = new Vector3(...HOST);
  let chapter: Chapter = 'asks';
  let beforeX = 0;
  let beforeZ = 0;
  let aside = 0;
  let clear = 0;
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
    const to = follow(behind, walker, lead, here);
    to.target.y += LOOKS_UP.high * viewAt(walker);
    aside = 0;
    if (!isInside(walker.x, walker.z)) return to;
    const { aspect, fov } = camera;
    const wide = Math.tan((fov / 2) * MathUtils.DEG2RAD) * aspect * behind.eye.z;
    const tooFar = Math.max(0, Math.abs(to.eye.x) - (HALF - FROM_WALL));
    aside = Math.sign(to.eye.x) * Math.min(tooFar / wide, ASIDE);
    to.eye.x -= aside * wide;
    to.target.x -= aside * wide;
    to.eye.y += liftOverHill(to.eye, walker);
    return to;
  }
  return {
    eye: cameraMan.eye,
    get aside() {
      return aside;
    },
    step(story, visitor, isAtOnce = false) {
      const walker = getsOn(visitor);
      const isNew = story.chapter !== chapter;
      chapter = story.chapter;
      if (builtPart(story) === 1) person.set(visitor.x, visitor.y, visitor.z);
      else person.set(...HOST);
      clear = MathUtils.clamp(clear + (isAboutHim(story) ? 1 : -1) / CLEARS_STEPS, 0, 1);
      const go = (to: Shot, haste: number, cuts = isCalm) =>
        isAtOnce || (cuts && isNew) ? cameraMan.cut(to) : cameraMan.step(to, haste);
      switch (chapter) {
        case 'asks':
          return go(NEAR, HASTE.grows);
        case 'turns':
          return go(NOTE, HASTE.nears);
        case 'builds':
          return go(
            isCalm ? far(camera) : between(NOTE, far(camera), partOf(story), here),
            HASTE.grows,
          );
        case 'shows':
          return go(far(camera), HASTE.grows);
        case 'helps':
          return go(far(camera), HASTE.rises);
        case 'runs':
        case 'throws back':
        case 'enjoys':
        case 'is over':
          return go(goAlong(walker), HASTE.follows);
        case 'asks again':
          return go(follow(OUTSIDE, walker, lead, here), HASTE.follows);
        case 'returns':
          return go(LAST, HASTE.grows, true);
        case 'boasts':
          return go(
            isCalm ? veryFar : between(LAST, veryFar, partOf(story, RISES_SECONDS), here),
            HASTE.grows,
          );
        case 'makes more':
        case 'begs':
          return go(veryFar, HASTE.rises);
      }
    },
    draw(share, visitor) {
      cameraMan.draw(share);
      // The lens is sharp at this distance.
      camera.focus = camera.position.distanceTo(person);
      camera.updateMatrixWorld();
      seeHim(camera, visitor, clear);
    },
  };
}
