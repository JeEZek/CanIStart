import { type PerspectiveCamera, type Scene, Vector3 } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { createLand } from '../land.ts';
import { HALF, isInside, WALL_THICK } from '../map.ts';
import { createAir } from './air.ts';
import { createSky } from './cloth.ts';
import { createFloor } from './floor.ts';
import { touchSky } from './touch.ts';

interface StageSet {
  /** Has he run into the painted sky? */
  readonly isNoseBlue: boolean;
  /** One step of the game while the visitor is there. */
  step(visitor: Walker): void;
  draw(share: number, camera: PerspectiveCamera): void;
}

/** The land and everything around it: the white floor and the painted sky. */
export function createStageSet(scene: Scene): StageSet {
  const air = createAir(scene);
  const floor = createFloor();
  const sky = createSky();
  scene.add(createLand(), floor.view, sky.back, sky.sides);

  const touched = new Vector3();
  let calm = Number.POSITIVE_INFINITY;
  let wasTouching = false;
  let isNoseBlue = false;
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
      // Whoever walks behind the back wall would be hidden by it.
      sky.back.visible = visitor.z >= -HALF - WALL_THICK;
      air.step(isInside(visitor.x, visitor.z));
    },
    draw(share, { position }) {
      sky.tremble(touched, Math.min(60, calm + share * STEP_SECONDS));
      floor.show(position.z);
      air.show(position.length());
    },
  };
}
