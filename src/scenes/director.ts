import { MathUtils, type PerspectiveCamera, Vector3 } from 'three/webgpu';
import type { Walker } from '../core/walk.ts';
import { seeHim } from '../shared/seeThrough.ts';
import { between, createCameraMan, follow, type Shot, shot } from '../world/camera.ts';
import { FLOOR, heightAt, LAST_PLACE, ROBOT } from '../world/map.ts';
import type { Shots } from '../world/set/index.ts';
import { createAlong } from './along.ts';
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

/** So many steps it takes until one sees him through everything, a third of a second. */
const CLEARS_STEPS = 20;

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
export function createDirector(camera: PerspectiveCamera, isCalm: boolean, shots: Shots): Director {
  const { far, veryFar } = shots;
  const cameraMan = createCameraMan(camera, NEAR);
  const along = createAlong(camera, isCalm, shots);
  const here = shot([0, 0, 0], [0, 0, 0]);
  const lead = isCalm ? 0 : 1;
  /** Whom one looks at: the robot, and as soon as he is there the visitor. */
  const person = new Vector3(...HOST);
  let chapter: Chapter = 'asks';
  let clear = 0;
  return {
    eye: cameraMan.eye,
    get aside() {
      return along.aside;
    },
    step(story, visitor, isAtOnce = false) {
      along.look(visitor);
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
          return go(along.shot(), HASTE.follows);
        case 'asks again':
          return go(follow(OUTSIDE, visitor, lead, here), HASTE.follows);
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
