import { listen, NO_WISH, type Wish } from '../core/input.ts';
import type { Look } from '../core/pace.ts';
import type { Play, Stage } from '../core/stage.ts';
import { STEP_SECONDS } from '../core/steps.ts';
import type { Land } from '../core/walk.ts';
import { findCv } from '../ui/cv.ts';
import { createPointer } from '../ui/pointer.ts';
import type { Assets } from '../world/assets.ts';
import { clock, LONG } from '../world/building/clock.ts';
import { createDaylight } from '../world/daylight.ts';
import { plantForest } from '../world/forest.ts';
import { waveAt } from '../world/growth.ts';
import { FARTHEST, heightAt } from '../world/map.ts';
import { createMeadow } from '../world/meadow/index.ts';
import { roofAt, slopeAt } from '../world/roofs.ts';
import { createScenery } from '../world/scenery.ts';
import { createStageSet } from '../world/set/index.ts';
import { createVisitor } from '../world/visitor.ts';
import { createWave } from '../world/wave.ts';
import { createBeginning } from './beginning.ts';
import { createDirector } from './director.ts';
import { EXTRAS_LOOKS, EXTRAS_ROOM, placeExtras } from './extras.ts';
import { createGrabbing } from './grabbing.ts';
import type { Guide } from './guide.ts';
import { createHandle } from './handle.ts';
import { createHost, TINY } from './host.ts';
import { createLearning } from './learning.ts';
import { createMoving } from './moving.ts';
import { FLOORS, placeThings, ROOM } from './places.ts';
import { countUnseen, isLost } from './search.ts';
import { sketchWorld } from './sketch.ts';
import * as tale from './story.ts';
import { createTalk } from './talk.ts';

/** When Kirill does the rest, he needs so many steps for each thing. */
const HELPS_EVERY = 42;
/** The world is built and the visitor stands at its beginning. */
const FINISHED: tale.Story = { chapter: 'runs', steps: 0 };

/** The whole game: the question, the building, the forest, the end. A guide plays instead of the person. */
export function openGame({ scene, camera, renderer }: Stage, assets: Assets, guide?: Guide): Play {
  const forest = plantForest([...ROOM, ...EXTRAS_ROOM], EXTRAS_LOOKS);
  const things = placeThings(assets.models);
  const extras = placeExtras(assets.models);
  const land: Land = {
    heightAt: (x, z) => Math.max(heightAt(x, z), things.floorAt(x, z), roofAt(x, z)),
    slopeAt,
    get obstacles() {
      return [...forest.obstacles, ...things.obstacles, ...extras.obstacles];
    },
  };

  const wave = createWave();
  const set = createStageSet(scene, assets.sky);
  const meadow = createMeadow(wave, forest.trees, FLOORS);
  const daylight = createDaylight(scene);
  const scenery = createScenery(forest.trees, renderer);
  const host = createHost(assets.robot, assets.models);
  const visitor = createVisitor(assets.visitor);
  for (const { view } of [daylight, meadow, scenery, things, extras, host, visitor])
    scene.add(view);
  const beginning = createBeginning();

  let story = tale.beginning;
  let progress: tale.Progress = { done: 0, all: things.done.length };
  const cv = findCv();
  const isReading = () => cv.isOpen;
  const grabbing = createGrabbing(things.all);
  const handle = createHandle(camera, renderer.domElement);
  const askWish = listen(renderer.domElement, isReading, handle.isAt);
  const asks = {
    start: () => {
      story = tale.sayYes(story);
    },
    sayNotYet: () => {
      story = tale.sayNotYet(story);
    },
    checkAll: () => {
      story = tale.checkAll(story);
    },
    callKirill: () => {
      cv.open(() => {
        story = tale.callKirill(story);
      });
    },
    askHelp: () => {
      story = tale.askHelp(story, progress);
    },
  };
  const talk = createTalk(sketchWorld(ROOM, forest.trees), asks, isReading);
  const wantsLessMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const him = createMoving(things, grabbing, land, wantsLessMotion);
  const hands = { ...asks, repair: () => things.finishNearest(him.now) };
  const pointer = createPointer();
  const director = createDirector(camera, wantsLessMotion, set.shots, renderer.domElement);

  let steps = 0;
  let unseen = 0;
  const learns = createLearning(handle);
  let shown = 0;
  let isPlain = false;

  function stepThings(wish: Wish): void {
    things.step(him.now, grabbing.held, wish);
    extras.step(him.now);
    set.step(him.now);
    if (story.chapter === 'helps' && story.steps % HELPS_EVERY === 0) things.finishNearest(him.now);
    const done = things.done.filter(Boolean).length;
    if (done !== progress.done) progress = { ...progress, done };
    scenery.sway();
    scenery.fall(extras.all.find(({ thing }) => thing.fellsForest)?.spot ?? null);
  }

  function draw(part: number, look: Look): void {
    guide?.see(look);
    if (look.isPlain !== isPlain) {
      isPlain = look.isPlain;
      scenery.simplify(isPlain);
      meadow.simplify(isPlain);
    }
    if (!isReading()) shown = part;
    const share = shown;
    const now = (steps + share) * STEP_SECONDS;
    // The camera itself still stands where it was in the last picture. After a cut that is far away.
    const eye = director.eye;
    const isBuilt = tale.isBuilt(story);
    beginning.tell(story, share);
    const grown = waveAt(clock.value / LONG.builds, FARTHEST);
    wave.grow(grown);
    set.draw(share);
    scenery.grow(grown);
    things.grow(grown, eye, tale.isAboutHim(story));
    extras.grow(grown, eye, tale.isAboutHim(story));
    const isPuzzled = story.chapter === 'returns' || story.chapter === 'boasts';
    // First he himself: a thing wants to know where his hands are.
    visitor.draw(him.before, him.now, share, now, isPuzzled, grabbing.grasp, him.act);
    things.draw(isBuilt ? share : 0);
    extras.draw(isBuilt ? share : 0);
    host.draw(story, now, share, grown, eye);
    visitor.nose.visible = set.isNoseBlue;
    visitor.view.visible = isBuilt && visitor.view.position.distanceTo(eye) < TINY;
    pointer.draw(share);
    handle.draw(grabbing.grip, him.now, him.act);
    set.boast(tale.boasted(story));
    if (!beginning.light(daylight, story, him.now, eye.y))
      daylight.follow(him.now.x, him.now.z, eye.y, look.isPlain);
    director.draw(share, visitor.view.position);
    set.grow(grown, camera);
    scenery.draw(camera);
    // Without motion there is no wind.
    meadow.draw(camera, visitor.view.position, wantsLessMotion ? 0 : now);
  }

  return {
    step() {
      // Behind the CV the picture stands still. Whatever is pressed there is not for the game.
      if (isReading()) return void askWish(director.him);
      steps++;
      story = tale.tell(story, progress);
      const wish = guide?.step(story, him.now, hands) ?? askWish(director.him);
      const isFree = tale.isFree(story);
      const asked = isFree ? wish : NO_WISH;
      him.step(story, asked);
      if (him.isAstray) story = tale.goAstray(story);
      const walker = him.now;
      handle.step(isFree ? grabbing : null, walker, wish, him.act);
      host.step(story, walker);
      director.step(story, him.act?.around ?? walker);
      if (tale.isBuilt(story)) stepThings(asked);
      const nearest = isFree ? things.nearest(walker) : null;
      if (isFree) unseen = countUnseen(unseen, nearest?.distance ?? 0);
      pointer.step(isLost(unseen) ? nearest : null, walker);
      talk.step(story, { walker, done: things.done, progress, knowsHow: learns(walker, asked) });
    },
    draw,
    rehearse(look) {
      const told = story;
      story = FINISHED;
      director.step(story, him.now, true);
      draw(0, look);
      story = told;
      director.step(story, him.now, true);
    },
  };
}
