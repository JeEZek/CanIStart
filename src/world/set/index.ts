import { type PerspectiveCamera, type Scene, Vector3 } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { createLand } from '../land.ts';
import { HALF, isInside, WALL_THICK } from '../map.ts';
import { createWave } from '../wave.ts';
import { createAir } from './air.ts';
import { createSky } from './cloth.ts';
import { createFloor } from './floor.ts';
import { createLadder } from './ladder.ts';
import { createSigns } from './signs.ts';
import { touchSky } from './touch.ts';
import { createWood } from './wood.ts';

/** The sky is painted in the last two of the ten seconds. */
const PAINTS_FROM = 0.8;
/** From so far away nobody can read a sign or see the ladder. */
const TINY = 34;

interface StageSet {
  /** Has he run into the painted sky? */
  readonly isNoseBlue: boolean;
  /** `built` goes from 0 to 1, and `grown` says how far the wave has come from the robot. */
  grow(built: number, grown: number, camera: PerspectiveCamera): void;
  /** One step of the game while the visitor is there. */
  step(visitor: Walker): void;
  draw(share: number): void;
}

/** The land and everything around it: the white floor, the painted sky and the wood behind it. */
export function createStageSet(scene: Scene): StageSet {
  const wave = createWave();
  const air = createAir(scene);
  const floor = createFloor(wave);
  const sky = createSky();
  const wood = createWood();
  const small = [...createSigns(), createLadder()];
  scene.add(createLand(wave), floor.view, sky.back, sky.sides);
  scene.add(wood.back, wood.sides);
  scene.add(...small);

  const touched = new Vector3();
  let calm = Number.POSITIVE_INFINITY;
  let wasTouching = false;
  let isNoseBlue = false;
  let isOutside = false;
  let isBehind = false;
  return {
    get isNoseBlue() {
      return isNoseBlue;
    },
    grow(built, grown, { position }) {
      wave.grow(grown);
      floor.grow(grown, position.z);
      sky.paint((built - PAINTS_FROM) / (1 - PAINTS_FROM));
      for (const one of small)
        one.visible = built === 1 && one.position.distanceTo(position) < TINY;
      air.show(1 - built, position.length());
      // Inside nobody may know that there is wood behind the sky.
      wood.sides.visible = isOutside;
      // Whoever walks behind the back wall would be hidden by it.
      wood.back.visible = isOutside && !isBehind;
      sky.back.visible = !isBehind;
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
      air.step(!isOutside);
    },
    draw(share) {
      sky.tremble(touched, Math.min(60, calm + share * STEP_SECONDS));
    },
  };
}
