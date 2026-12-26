import type { PerspectiveCamera, Scene } from 'three/webgpu';
import type { Walker } from '../../core/walk.ts';
import { createLand } from '../land.ts';
import { HALF, isInside, WALL_THICK } from '../map.ts';
import { createAir } from './air.ts';
import { createSky } from './cloth.ts';
import { createFloor } from './floor.ts';

interface StageSet {
  /** One step of the game while the visitor is there. */
  step(visitor: Walker): void;
  draw(camera: PerspectiveCamera): void;
}

/** The land and everything around it: the white floor and the painted sky. */
export function createStageSet(scene: Scene): StageSet {
  const air = createAir(scene);
  const floor = createFloor();
  const sky = createSky();
  scene.add(createLand(), floor.view, sky.back, sky.sides);

  return {
    step(visitor) {
      // Whoever walks behind the back wall would be hidden by it.
      sky.back.visible = visitor.z >= -HALF - WALL_THICK;
      air.step(isInside(visitor.x, visitor.z));
    },
    draw({ position }) {
      floor.show(position.z);
      air.show(position.length());
    },
  };
}
