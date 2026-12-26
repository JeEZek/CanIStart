import type { PerspectiveCamera, Scene } from 'three/webgpu';
import { createAir } from './air.ts';
import { createFloor } from './floor.ts';

interface StageSet {
  draw(camera: PerspectiveCamera): void;
}

/** The white floor and the white air. */
export function createStageSet(scene: Scene): StageSet {
  const air = createAir(scene);
  scene.add(createFloor());

  return {
    draw({ position }) {
      air.show(position.length());
    },
  };
}
