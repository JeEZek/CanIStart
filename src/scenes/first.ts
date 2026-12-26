import { BoxGeometry, Mesh, MeshStandardMaterial } from 'three/webgpu';
import type { Play, Stage } from '../core/stage.ts';
import { STEP_SECONDS } from '../core/steps.ts';
import { CORAL } from '../shared/colours.ts';
import { createDaylight } from '../world/daylight.ts';
import { createStageSet } from '../world/set/index.ts';

const SIZE = 1.4;
const TURNS_PER_SECOND = 0.1;
const ANGLE_PER_STEP = TURNS_PER_SECOND * 2 * Math.PI * STEP_SECONDS;

/** The white floor, light and one cube. It only proves that everything runs. */
export function openFirstScene({ scene, camera }: Stage): Play {
  const cube = new Mesh(
    new BoxGeometry(SIZE, SIZE, SIZE),
    new MeshStandardMaterial({ color: CORAL, roughness: 0.6 }),
  );
  cube.position.y = SIZE / 2;
  cube.castShadow = true;

  const set = createStageSet(scene);
  scene.add(createDaylight(), cube);
  camera.position.set(0, 7, 13);
  camera.lookAt(0, 0.4, 0);

  let steps = 0;
  return {
    step() {
      steps++;
    },
    draw(share) {
      cube.rotation.y = (steps + share) * ANGLE_PER_STEP;
      set.draw(camera);
    },
  };
}
