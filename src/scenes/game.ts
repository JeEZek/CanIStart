import { listen } from '../core/input.ts';
import type { Play, Stage } from '../core/stage.ts';
import { type Land, standAt, walk } from '../core/walk.ts';
import { findCv } from '../ui/cv.ts';
import { createCameraMan, follow, shot } from '../world/camera.ts';
import { createDaylight } from '../world/daylight.ts';
import { plantForest } from '../world/forest.ts';
import { heightAt, START } from '../world/map.ts';
import { createScenery } from '../world/scenery.ts';
import { createStageSet } from '../world/set/index.ts';
import { createVisitor } from '../world/visitor.ts';

/** Where the camera stands, seen from the visitor. It looks a little higher than his head, because the sky is worth it. */
const BEHIND = shot([0, 4.6, 9], [0, 1.6, -2]);
/** Which part of the way the camera goes in one step. */
const HASTE = 0.07;

/** The whole game: the forest and the visitor who runs around in it. */
export function openGame({ scene, camera, renderer }: Stage): Play {
  const forest = plantForest();
  const land: Land = { heightAt, obstacles: forest.obstacles };
  let walker = standAt(START.x, START.z, land);
  let before = walker;

  const set = createStageSet(scene);
  const daylight = createDaylight();
  const scenery = createScenery(forest.trees);
  const visitor = createVisitor();
  for (const { view } of [daylight, scenery, visitor]) scene.add(view);

  const cv = findCv();
  const isReading = () => cv.isOpen;
  const askWish = listen(renderer.domElement, isReading);
  // For somebody who wants less motion the camera does not hurry ahead.
  const lead = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1;
  const place = shot([0, 0, 0], [0, 0, 0]);
  const cameraMan = createCameraMan(camera, follow(BEHIND, walker, 0, place));

  let shown = 0;

  return {
    step() {
      // Behind the CV the picture stands still. Whatever is pressed there is not for the game.
      if (isReading()) return void askWish();
      before = walker;
      walker = walk(walker, askWish(), land);
      cameraMan.step(follow(BEHIND, walker, lead, place), HASTE);
      set.step(walker);
      scenery.clear(cameraMan.eye, walker);
    },
    draw(part) {
      if (!isReading()) shown = part;
      const share = shown;
      set.draw(camera);
      visitor.draw(before, walker, share);
      daylight.follow(walker.x, walker.z, camera.position.y);
      cameraMan.draw(share);
    },
  };
}
