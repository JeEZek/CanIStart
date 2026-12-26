import { listen } from '../core/input.ts';
import type { Play, Stage } from '../core/stage.ts';
import { type Land, standAt, walk } from '../core/walk.ts';
import { findCv } from '../ui/cv.ts';
import { createDaylight } from '../world/daylight.ts';
import { plantForest } from '../world/forest.ts';
import { heightAt, START } from '../world/map.ts';
import { createScenery } from '../world/scenery.ts';
import { createStageSet } from '../world/set/index.ts';
import { createVisitor } from '../world/visitor.ts';
import { createDirector } from './director.ts';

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
  const wantsLessMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const director = createDirector(camera, wantsLessMotion, walker);

  let shown = 0;

  return {
    step() {
      // Behind the CV the picture stands still. Whatever is pressed there is not for the game.
      if (isReading()) return void askWish(0);
      before = walker;
      walker = walk(walker, askWish(director.aside), land);
      director.step(walker);
      set.step(walker);
      scenery.clear(director.eye, walker);
    },
    draw(part) {
      if (!isReading()) shown = part;
      const share = shown;
      set.draw(share, camera);
      visitor.nose.visible = set.isNoseBlue;
      visitor.draw(before, walker, share);
      daylight.follow(walker.x, walker.z, camera.position.y);
      director.draw(share);
    },
  };
}
