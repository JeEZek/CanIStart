import { listen } from '../core/input.ts';
import type { Play, Stage } from '../core/stage.ts';
import { STILL, walk } from '../core/walk.ts';
import { createCameraMan, follow, shot } from '../world/camera.ts';
import { createDaylight } from '../world/daylight.ts';
import { createStageSet } from '../world/set/index.ts';
import { createVisitor } from '../world/visitor.ts';

/** Where the camera stands, seen from the visitor. */
const BEHIND = shot([0, 4.6, 9], [0, 1, -2]);
/** Which part of the way the camera goes in one step. */
const HASTE = 0.07;

/** The whole game: the white floor and the visitor who runs around on it. */
export function openGame({ scene, camera, renderer }: Stage): Play {
  let walker = { ...STILL, turn: Math.PI };
  let before = walker;

  const set = createStageSet(scene);
  const daylight = createDaylight();
  const visitor = createVisitor();
  scene.add(daylight.view, visitor.view);

  const askWish = listen(renderer.domElement);
  // For somebody who wants less motion the camera does not hurry ahead.
  const lead = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1;
  const place = shot([0, 0, 0], [0, 0, 0]);
  const cameraMan = createCameraMan(camera, follow(BEHIND, walker, 0, place));

  return {
    step() {
      before = walker;
      walker = walk(walker, askWish());
      cameraMan.step(follow(BEHIND, walker, lead, place), HASTE);
    },
    draw(share) {
      set.draw(camera);
      visitor.draw(before, walker, share);
      daylight.follow(walker.x, walker.z, camera.position.y);
      cameraMan.draw(share);
    },
  };
}
