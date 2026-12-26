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
  scene.add(createLand(), createFloor());

  return {
    draw({ position }) {
      air.show(position.length());
    },
  };
}
