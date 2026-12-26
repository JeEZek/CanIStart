import type { PerspectiveCamera, Scene } from 'three/webgpu';
import { createLand } from '../land.ts';
import { createAir } from './air.ts';
import { createFloor } from './floor.ts';

interface StageSet {
  draw(camera: PerspectiveCamera): void;
}

/** The land and the white floor around it. */
export function createStageSet(scene: Scene): StageSet {
  const air = createAir(scene);
  const floor = createFloor();
  scene.add(createLand(), floor.view);

  return {
    draw({ position }) {
      floor.show(position.z);
      air.show(position.length());
    },
  };
}
