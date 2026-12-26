import { listen } from '../core/input.ts';
import type { Play, Stage } from '../core/stage.ts';
import { STEP_SECONDS } from '../core/steps.ts';
import { type Land, standAt, walk } from '../core/walk.ts';
import { findCv } from '../ui/cv.ts';
import { createPanel } from '../ui/panel.ts';
import { createDaylight } from '../world/daylight.ts';
import { plantForest } from '../world/forest.ts';
import { heightAt, ROBOT, START } from '../world/map.ts';
import { createRobot } from '../world/robot.ts';
import { createScenery } from '../world/scenery.ts';
import { createStageSet } from '../world/set/index.ts';
import { createVisitor } from '../world/visitor.ts';
import { createDirector } from './director.ts';
import { HOW_TO_RUN } from './texts.ts';

/** Whoever has run so far and jumped once needs no hint any more, and whoever has run very far does not want one. */
const LEARNS_WAY = 15;
const TIRES_WAY = 70;

/** The whole game: the forest and the visitor who runs around in it. */
export function openGame({ scene, camera, renderer }: Stage): Play {
  const forest = plantForest();
  const land: Land = { heightAt, obstacles: forest.obstacles };
  let walker = standAt(START.x, START.z, land);
  let before = walker;

  const set = createStageSet(scene);
  const daylight = createDaylight();
  const scenery = createScenery(forest.trees);
  const robot = createRobot();
  robot.view.position.set(ROBOT.x, heightAt(ROBOT.x, ROBOT.z), ROBOT.z);
  const visitor = createVisitor();
  for (const { view } of [daylight, scenery, robot, visitor]) scene.add(view);

  const cv = findCv();
  const isReading = () => cv.isOpen;
  const askWish = listen(renderer.domElement, isReading);
  const panel = createPanel();
  const wantsLessMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const director = createDirector(camera, wantsLessMotion, walker);

  let steps = 0;
  let hasJumped = false;
  let shown = 0;

  return {
    step() {
      // Behind the CV the picture stands still. Whatever is pressed there is not for the game.
      if (isReading()) return void askWish(0);
      steps++;
      const wish = askWish(director.aside);
      hasJumped ||= wish.jump;
      before = walker;
      walker = walk(walker, wish, land);
      director.step(walker);
      set.step(walker);
      scenery.clear(director.eye, walker);
      const knowsHow = walker.way > (hasJumped ? LEARNS_WAY : TIRES_WAY);
      panel.show(knowsHow ? null : HOW_TO_RUN);
    },
    draw(part) {
      if (!isReading()) shown = part;
      const share = shown;
      set.draw(share, camera);
      robot.draw((steps + share) * STEP_SECONDS);
      visitor.nose.visible = set.isNoseBlue;
      visitor.draw(before, walker, share);
      daylight.follow(walker.x, walker.z, camera.position.y);
      director.draw(share);
    },
  };
}
