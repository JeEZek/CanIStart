import { type PerspectiveCamera, type Scene, Vector3 } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { type Shot, shot } from '../camera.ts';
import { FLOOR, HALF, isInside, ROBOT, WALL_THICK, WALL_TOP } from '../map.ts';
import type { Wave } from '../wave.ts';
import { createAir } from './air.ts';
import { createSky } from './cloth.ts';
import { createFloor } from './floor.ts';
import { createLadder } from './ladder.ts';
import { createOthers } from './others.ts';
import { createBillboard, createSigns } from './signs.ts';
import { touchSky } from './touch.ts';
import { createWood } from './wood.ts';

/** The sky is painted in the last two of the ten seconds. */
const PAINTS_FROM = 0.8;
/** The proud picture is taken from here, inside of the walls. */
const PROUD = { y: 18.5, z: 47 };
/** Its upper edge stays so far below the top of the back wall. */
const HIDES = 1;
/** From so far away nobody can read a sign or see the ladder. */
const TINY = 34;
const RADIANS = Math.PI / 180;

/** Steep enough that nobody sees over the wall, also in the high window of a phone. */
function farShot(angle: number): Shot {
  const long = PROUD.z + HALF;
  const upperEdge = Math.atan2(WALL_TOP - HIDES - PROUD.y, long);
  const down = (angle * RADIANS) / 2 - upperEdge;
  return shot([0, PROUD.y, PROUD.z], [0, PROUD.y - Math.tan(down) * 10, PROUD.z - 10]);
}

/** Where the camera stands when it shows the whole world. */
export interface Shots {
  /** A little behind the visitor, seen from him. */
  readonly behind: Shot;
  /** The proud picture after the building. The visitor must not see anything that is wrong. */
  far(camera: PerspectiveCamera): Shot;
  /** The end: this world and the 99 others. */
  readonly veryFar: Shot;
}

interface StageSet {
  readonly shots: Shots;
  /** Has he run into the painted sky? */
  readonly isNoseBlue: boolean;
  /** `built` goes from 0 to 1, and `grown` says how far the wave has come from the robot. */
  grow(built: number, grown: number, camera: PerspectiveCamera): void;
  /** One step of the game while the visitor is there. */
  step(visitor: Walker): void;
  draw(share: number): void;
  /** Up to 1 the 99 others jump up one after the other, up to 2 there come 99 more. */
  boast(part: number): void;
}

/** Everything around the land: the white floor, the painted sky and the wood behind it. At the end there are 99 more. */
export function createStageSet(scene: Scene, wave: Wave): StageSet {
  const air = createAir(scene);
  const floor = createFloor();
  const sky = createSky();
  const wood = createWood();
  const small = [...createSigns(), createLadder()];
  const others = createOthers();
  const billboard = createBillboard();
  scene.add(floor.view, sky.back, sky.sides);
  scene.add(wood.back, wood.sides);
  scene.add(...small, others.view, billboard);

  let angle = 0;
  let far = farShot(angle);
  /** Who is looked at: the robot, and as soon as he is there the visitor. */
  const person = new Vector3(ROBOT.x, FLOOR, ROBOT.z);
  const touched = new Vector3();
  let calm = Number.POSITIVE_INFINITY;
  let wasTouching = false;
  let isNoseBlue = false;
  let isOutside = false;
  let isBehind = false;
  let isOver = false;
  return {
    shots: {
      // It looks a little higher than his head, because the sky is worth it.
      behind: shot([0, 4.6, 9], [0, 1.6, -2]),
      far({ fov }) {
        if (fov !== angle) far = farShot(fov);
        angle = fov;
        return far;
      },
      veryFar: shot([-42, 118, 238], [24, -12, 0]),
    },
    get isNoseBlue() {
      return isNoseBlue;
    },
    grow(built, grown, camera) {
      const { position } = camera;
      camera.focus = position.distanceTo(person);
      wave.grow(grown);
      floor.grow(grown, position.z);
      sky.paint((built - PAINTS_FROM) / (1 - PAINTS_FROM));
      for (const one of small)
        one.visible = built === 1 && one.position.distanceTo(position) < TINY;
      air.show(1 - built, position);
      // Inside nobody may know that there is wood behind the sky.
      const isKnown = isOutside || isOver;
      // Whoever walks behind the back wall would be hidden by it.
      const isInTheWay = isBehind && !isOver;
      wood.sides.visible = isKnown;
      wood.back.visible = isKnown && !isInTheWay;
      sky.back.visible = !isInTheWay;
    },
    step(visitor) {
      const touch = touchSky(visitor);
      person.set(visitor.x, visitor.y, visitor.z);
      calm += STEP_SECONDS;
      if (touch && !wasTouching) {
        touched.set(touch.x, touch.y, touch.z);
        calm = 0;
        isNoseBlue = true;
      }
      wasTouching = touch !== null;
      isOutside = !isInside(visitor.x, visitor.z);
      isBehind = visitor.z < -HALF - WALL_THICK;
      air.step(!isOutside && !isOver);
    },
    draw(share) {
      sky.tremble(touched, Math.min(60, calm + share * STEP_SECONDS));
    },
    boast(part) {
      isOver = part > 0;
      billboard.visible = isOver;
      others.show(part);
    },
  };
}
