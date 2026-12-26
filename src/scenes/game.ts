import { listen } from '../core/input.ts';
import type { Play, Stage } from '../core/stage.ts';
import { STILL, walk } from '../core/walk.ts';
import { createDaylight } from '../world/daylight.ts';
import { createStageSet } from '../world/set/index.ts';
import { createVisitor } from '../world/visitor.ts';

/** The whole game: the white floor and the visitor who runs around on it. */
export function openGame({ scene, camera, renderer }: Stage): Play {
  let walker = { ...STILL, turn: Math.PI };
  let before = walker;

  const set = createStageSet(scene);
  const daylight = createDaylight();
  const visitor = createVisitor();
  scene.add(daylight, visitor.view);

  const askWish = listen(renderer.domElement);
  return {
    step() {
      before = walker;
      walker = walk(walker, askWish());
    },
    draw(share) {
      visitor.draw(before, walker, share);
      const { x, z } = visitor.view.position;
      daylight.position.set(x, 0, z);
      // The camera never turns. It goes along behind him.
      camera.position.set(x, 4.6, z + 9);
      camera.lookAt(x, 1, z - 2);
      set.draw(camera);
    },
  };
}
