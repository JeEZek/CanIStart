import { type PerspectiveCamera, type Scene, type Texture, Vector3 } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { clock, LONG, partOf, RUNS_AT } from '../building/clock.ts';
import { type Shot, shot } from '../camera.ts';
import { HALF, isInside, WALL_THICK, WALL_TOP } from '../map.ts';
import { createAir } from './air.ts';
import { createSky } from './cloth.ts';
import { createFloor } from './floor.ts';
import { createLadder } from './ladder.ts';
import { createOthers } from './others.ts';
import { createBillboard, createSigns } from './signs.ts';
import { touchSky } from './touch.ts';
import { createWood } from './wood.ts';

/** While the camera comes down to the visitor the empty air becomes that of the evening. */
const EVENING = { from: RUNS_AT - 1.2, long: 0.8 };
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
  /** The proud picture after the building. The visitor must not see anything that is wrong. */
  far(camera: PerspectiveCamera): Shot;
  /** The end: this world and the 99 others. */
  readonly veryFar: Shot;
}

interface StageSet {
  readonly shots: Shots;
  /** Has he run into the painted sky? */
  readonly isNoseBlue: boolean;
  /** Shows how much of it is there now. `grown` says how far the wave has come from the robot. `camera` has to be where it takes the picture. */
  grow(grown: number, camera: PerspectiveCamera): void;
  /** One step of the game while the visitor is there. */
  step(visitor: Walker): void;
  draw(share: number): void;
  /** Up to 1 the 99 others jump up one after the other, up to 2 there come 99 more. */
  boast(part: number): void;
}

/** Everything around the land: the white floor, the painted sky and the wood behind it. At the end there are 99 more. */
export function createStageSet(scene: Scene, painting: Texture): StageSet {
  const air = createAir(scene);
  const floor = createFloor();
  const sky = createSky(painting);
  const wood = createWood();
  const small = [...createSigns(), createLadder()];
  const others = createOthers();
  const billboard = createBillboard();
  scene.add(floor.view, sky.view);
  scene.add(wood.back, wood.sides);
  scene.add(...small, others.view, billboard);

  let angle = 0;
  let far = farShot(angle);
  const touched = new Vector3();
  let calm = Number.POSITIVE_INFINITY;
  let wasTouching = false;
  let isNoseBlue = false;
  let isOutside = false;
  let isBehind = false;
  let isOver = false;
  return {
    shots: {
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
    grow(grown, camera) {
      const eye = camera.position;
      floor.grow(grown, camera);
      const isBuilt = clock.value >= LONG.builds;
      const painted = partOf('sky');
      sky.paint(painted);
      for (const one of small) one.visible = isBuilt && one.position.distanceTo(eye) < TINY;
      air.show(1 - smooth((clock.value - EVENING.from) / EVENING.long), eye);
      // Inside nobody may know that there is wood behind the sky.
      const isKnown = isOutside || isOver;
      // Whoever walks behind the back wall would be hidden by it.
      const isInTheWay = isBehind && !isOver;
      wood.sides.visible = isKnown;
      wood.back.visible = isKnown && !isInTheWay;
      sky.hideBack(isInTheWay);
      sky.view.visible = painted > 0;
    },
    step(visitor) {
      const touch = touchSky(visitor);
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
