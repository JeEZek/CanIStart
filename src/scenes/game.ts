import { listen, type Wish } from '../core/input.ts';
import type { Play, Stage } from '../core/stage.ts';
import { STEP_SECONDS } from '../core/steps.ts';
import { type Circle, type Land, standAt, type Walker, walk } from '../core/walk.ts';
import { createHand } from '../things/hand/index.ts';
import { findCv } from '../ui/cv.ts';
import { createDaylight } from '../world/daylight.ts';
import { plantForest } from '../world/forest.ts';
import { fromRobot, sizeAt, waveAt } from '../world/growth.ts';
import { FARTHEST, heightAt, START } from '../world/map.ts';
import { createScenery } from '../world/scenery.ts';
import { createStageSet } from '../world/set/index.ts';
import { createVisitor } from '../world/visitor.ts';
import { createDirector } from './director.ts';
import { createHost, TINY } from './host.ts';
import * as tale from './story.ts';
import { createTalk } from './talk.ts';

/** Whoever has run so far and jumped once needs no hint any more, and whoever has run very far does not want one. */
const LEARNS_WAY = 15;
const TIRES_WAY = 70;
/** Here the hand stands, right beside the trail. */
const HAND: Circle = { x: -5.5, z: 27.3, radius: 5 };
const NOBODY_ASKS: Wish = { right: 0, ahead: 0, jump: false };

/** Puts the hand down. It stands in its own small world and wants to know where the visitor is there. */
function placeHand() {
  const { x, z } = HAND;
  const y = heightAt(x, z);
  const hand = createHand();
  hand.view.position.set(x, y, z);
  return {
    view: hand.view,
    obstacles: hand.obstacles.map((one) => ({ ...one, x: one.x + x, z: one.z + z })),
    grow: (grown: number) => hand.view.scale.setScalar(sizeAt(grown, fromRobot(x, z))),
    step: (visitor: Walker) =>
      hand.step({ ...visitor, x: visitor.x - x, y: visitor.y - y, z: visitor.z - z }),
    draw: hand.draw,
  };
}

/** The whole game: the question, the building, the forest. */
export function openGame({ scene, camera, renderer }: Stage): Play {
  const forest = plantForest([HAND]);
  const hand = placeHand();
  const land: Land = { heightAt, obstacles: [...forest.obstacles, ...hand.obstacles] };
  let walker = standAt(START.x, START.z, land);
  let before = walker;

  const set = createStageSet(scene);
  const daylight = createDaylight();
  const scenery = createScenery(forest.trees);
  const host = createHost();
  const visitor = createVisitor();
  for (const { view } of [daylight, scenery, hand, host, visitor]) scene.add(view);

  let story = tale.beginning;
  const cv = findCv();
  const isReading = () => cv.isOpen;
  const askWish = listen(renderer.domElement, isReading);
  const talk = createTalk(
    {
      start: () => {
        story = tale.sayYes(story);
      },
      showCv: cv.open,
    },
    isReading,
  );
  const wantsLessMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const director = createDirector(camera, wantsLessMotion, set.shots);

  let steps = 0;
  let hasJumped = false;
  let shown = 0;

  function stepThings(): void {
    hand.step(walker);
    set.step(walker);
    scenery.clear(director.eye, walker);
  }

  return {
    step() {
      // Behind the CV the picture stands still. Whatever is pressed there is not for the game.
      if (isReading()) return void askWish(0);
      steps++;
      story = tale.tell(story);
      const isFree = tale.isFree(story);
      const wish = askWish(director.aside);
      hasJumped ||= isFree && wish.jump;
      before = walker;
      walker = walk(walker, isFree ? wish : NOBODY_ASKS, land);
      director.step(story, walker);
      if (tale.builtPart(story) === 1) stepThings();
      const knowsHow = walker.way > (hasJumped ? LEARNS_WAY : TIRES_WAY);
      talk.step(story, knowsHow);
    },
    draw(part) {
      if (!isReading()) shown = part;
      const share = shown;
      const eye = camera.position;
      const built = tale.builtPart(story);
      const grown = waveAt(built, FARTHEST);
      set.grow(built, grown, camera);
      set.draw(share);
      scenery.grow(grown);
      hand.grow(grown);
      hand.draw(built === 1 ? share : 0);
      host.draw(story, (steps + share) * STEP_SECONDS, grown, eye);
      visitor.nose.visible = set.isNoseBlue;
      visitor.draw(before, walker, share);
      visitor.view.visible =
        built === 1 && !host.isLeaving && visitor.view.position.distanceTo(eye) < TINY;
      daylight.follow(walker.x, walker.z, eye.y);
      director.draw(share);
    },
  };
}
