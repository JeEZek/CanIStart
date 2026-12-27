import { listen, NO_WISH, type Wish } from '../core/input.ts';
import type { Look } from '../core/pace.ts';
import type { Play, Stage } from '../core/stage.ts';
import { STEP_SECONDS } from '../core/steps.ts';
import { type Land, standAt } from '../core/walk.ts';
import { findCv } from '../ui/cv.ts';
import { createPointer } from '../ui/pointer.ts';
import type { Assets } from '../world/assets.ts';
import { createDaylight } from '../world/daylight.ts';
import { plantForest } from '../world/forest.ts';
import { waveAt } from '../world/growth.ts';
import { FARTHEST, heightAt, LAST_PLACE, START } from '../world/map.ts';
import { createMeadow } from '../world/meadow/index.ts';
import { createScenery } from '../world/scenery.ts';
import { createStageSet } from '../world/set/index.ts';
import { createVisitor } from '../world/visitor.ts';
import { createWave } from '../world/wave.ts';
import { flyHome, isAstray, wayOutside } from './astray.ts';
import { createDirector } from './director.ts';
import { EXTRAS_LOOKS, EXTRAS_ROOM, placeExtras } from './extras.ts';
import { createGrabbing } from './grabbing.ts';
import type { Guide } from './guide.ts';
import { createHandle } from './handle.ts';
import { createHost, TINY } from './host.ts';
import { createLearning } from './learning.ts';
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
    heightAt: (x, z) => Math.max(heightAt(x, z), things.floorAt(x, z)),
    obstacles: [...forest.obstacles, ...things.obstacles, ...extras.obstacles],
  };
  let walker = standAt(START.x, START.z, land);
  let before = walker;
  let thrownFrom = walker;

  const wave = createWave();
  const set = createStageSet(scene, assets.sky);
  const meadow = createMeadow(wave, forest.trees, FLOORS);
  const daylight = createDaylight(scene);
  const scenery = createScenery(forest.trees, renderer);
  const host = createHost(assets.robot, assets.models);
  const visitor = createVisitor(assets.visitor);
  for (const { view } of [daylight, meadow, scenery, things, extras, host, visitor])
    scene.add(view);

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
      thrownFrom = walker;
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
  const hands = { ...asks, repair: () => things.finishNearest(walker) };
  const pointer = createPointer();
  const wantsLessMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const director = createDirector(camera, wantsLessMotion, set.shots, renderer.domElement);

  let steps = 0;
  let unseen = 0;
  let outside = 0;
  const learns = createLearning(handle);
  let chapter = story.chapter;
  let shown = 0;
  let isPlain = false;

  /** The story puts him somewhere else. */
  function stand({ x, z }: { x: number; z: number }, turn: number): void {
    walker = { ...standAt(x, z, land), way: walker.way, turn };
    before = walker;
  }

  /** One step of the visitor. He runs himself, only sometimes the story moves him. */
  function move(wish: Wish): void {
    const isNew = story.chapter !== chapter;
    chapter = story.chapter;
    before = walker;
    // Whoever wants less motion is back at once.
    const flown = wantsLessMotion ? 1 : tale.partOf(story);
    if (chapter === 'throws back') walker = flyHome(thrownFrom, flown, land);
    else if (isNew && chapter === 'returns') stand(LAST_PLACE, 0);
    else if (isNew && chapter === 'is over') stand(START, Math.PI);
    else walker = grabbing.step(walker, wish, land);
    outside = wayOutside(outside, before, walker);
    if (isAstray(outside, walker)) story = tale.goAstray(story);
  }

  function stepThings(): void {
    things.step(walker, grabbing.held);
    extras.step(walker);
    set.step(walker);
    if (story.chapter === 'helps' && story.steps % HELPS_EVERY === 0) things.finishNearest(walker);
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
    const eye = camera.position;
    const built = tale.builtPart(story);
    const grown = waveAt(built, FARTHEST);
    wave.grow(grown);
    set.grow(built, grown, eye);
    set.draw(share);
    scenery.grow(grown);
    things.grow(grown, eye, tale.isAboutHim(story));
    extras.grow(grown, eye, tale.isAboutHim(story));
    things.draw(built === 1 ? share : 0);
    extras.draw(built === 1 ? share : 0);
    host.draw(story, now, share, grown, eye);
    visitor.nose.visible = set.isNoseBlue;
    const isPuzzled = story.chapter === 'returns' || story.chapter === 'boasts';
    visitor.draw(before, walker, share, now, isPuzzled, grabbing.grasp);
    visitor.view.visible =
      built === 1 && !host.isLeaving && visitor.view.position.distanceTo(eye) < TINY;
    pointer.draw(share);
    handle.draw(grabbing.grip, walker);
    set.boast(tale.boasted(story));
    daylight.follow(walker.x, walker.z, eye.y, look.isPlain);
    director.draw(share, visitor.view.position);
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
      const wish = guide?.step(story, walker, hands) ?? askWish(director.him);
      const isFree = tale.isFree(story);
      const asked = isFree ? wish : NO_WISH;
      move(asked);
      handle.step(isFree ? grabbing : null, walker, wish);
      host.step(story, walker);
      director.step(story, walker);
      if (tale.builtPart(story) === 1) stepThings();
      const nearest = isFree ? things.nearest(walker) : null;
      if (isFree) unseen = countUnseen(unseen, nearest?.distance ?? 0);
      pointer.step(isLost(unseen) ? nearest : null, walker);
      talk.step(story, { walker, done: things.done, progress, knowsHow: learns(walker, asked) });
    },
    draw,
    rehearse(look) {
      const told = story;
      story = FINISHED;
      director.step(story, walker, true);
      draw(0, look);
      story = told;
      director.step(story, walker, true);
    },
  };
}
