import { type PerspectiveCamera, type Scene, Vector3 } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { createLand } from '../land.ts';
import { HALF, isInside, WALL_THICK } from '../map.ts';
import { createAir } from './air.ts';
import { createSky } from './cloth.ts';
import { createFloor } from './floor.ts';
import { createLadder } from './ladder.ts';
import { createSigns } from './signs.ts';
import { touchSky } from './touch.ts';
import { createWood } from './wood.ts';

/** From so far away nobody can read a sign or see the ladder. */
const TINY = 34;

interface StageSet {
  /** Has he run into the painted sky? */
  readonly isNoseBlue: boolean;
  /** One step of the game while the visitor is there. */
  step(visitor: Walker): void;
  draw(share: number, camera: PerspectiveCamera): void;
}

/** The land and everything around it: the white floor, the painted sky and the wood behind it. */
export function createStageSet(scene: Scene): StageSet {
  const air = createAir(scene);
  const floor = createFloor();
  const sky = createSky();
  const wood = createWood();
  const small = [...createSigns(), createLadder()];
  scene.add(createLand(), floor.view, sky.back, sky.sides);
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
    draw(share, { position }) {
      sky.tremble(touched, Math.min(60, calm + share * STEP_SECONDS));
      floor.show(position.z);
      for (const one of small) one.visible = one.position.distanceTo(position) < TINY;
      air.show(position.length());
      // Inside nobody may know that there is wood behind the sky.
      wood.sides.visible = isOutside;
      // Whoever walks behind the back wall would be hidden by it.
      wood.back.visible = isOutside && !isBehind;
      sky.back.visible = !isBehind;
    },
  };
}
