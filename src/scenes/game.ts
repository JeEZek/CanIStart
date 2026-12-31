import { smooth } from '../core/curves.ts';
import { NO_WISH, type Wish } from '../core/input.ts';
import type { Look } from '../core/pace.ts';
import type { Play, Stage } from '../core/stage.ts';
import { STEP_SECONDS } from '../core/steps.ts';
import { standAt, type Walker } from '../core/walk.ts';
import { findCv } from '../ui/cv.ts';
import { createPointer } from '../ui/pointer.ts';
import type { Assets } from '../world/assets.ts';
import { hasVisitor } from '../world/building/arrival.ts';
import { START } from '../world/map.ts';
import { hurry } from './beginning.ts';
import { buildWorld } from './build.ts';
import { createControls } from './controls.ts';
import { createDirector } from './director.ts';
import { gladly } from './finale/joy.ts';
import { createProgram } from './finale/program.ts';
import { createGrabbing } from './grabbing.ts';
import type { Guide } from './guide.ts';
import { createHearing } from './heard/index.ts';
import { TINY } from './host.ts';
import { createLearning } from './learning.ts';
import { createMoving } from './moving.ts';
import { createRecord } from './record.ts';
import { countUnseen, isLost } from './search.ts';
import { sketchWorld } from './sketch.ts';
import * as tale from './story.ts';
import { createTalk } from './talk.ts';

/** When Kirill does the rest, he needs so many steps for each thing. */
const HELPS_EVERY = 42;
/** While the camera rises the shadows leave him, until they are in the middle of the world. */
const ALL_SHADOWS = { from: 18, to: 68 };
/** The world is built and the visitor stands at its beginning. */
const FINISHED: tale.Story = { chapter: 'runs', steps: 0 };

/** The whole game: the question, the building, the forest, the end. A guide plays instead of the person. */
export function openGame({ scene, camera, renderer }: Stage, assets: Assets, guide?: Guide): Play {
  const wantsLessMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Whoever closes the CV has read it, also when he has opened it himself while the last note was still flying.
  const cv = findCv(() => {
    story = tale.putAway(story);
  });
  const built = buildWorld({ scene, camera, renderer }, assets, wantsLessMotion, cv.noteSize);
  const { forest, things, extras, land, set, meadow, daylight, scenery } = built;
  const { host, visitor, joy, finale, beginning } = built;
  /** While he falls into the world, the camera and all things already see him there. */
  const onTheRoad = standAt(START.x, START.z, land);

  let story = tale.beginning;
  let progress: tale.Progress = { done: 0, all: things.done.length };
  const isReading = () => cv.isOpen;
  const grabbing = createGrabbing(things.all);
  const canvas = renderer.domElement;
  const { handle, askWish } = createControls(camera, canvas, isReading, () => talk.isMapUp);
  const tells = (next: (story: tale.Story) => tale.Story) => () => {
    story = next(story);
  };
  const asks = {
    start: tells(tale.sayYes),
    sayNotYet: tells(tale.sayNotYet),
    lookAround: tells(tale.lookAround),
    askHelp: tells((now) => tale.askHelp(now, progress)),
    callKirill: () => {
      // In the end his note comes flying. On the first screen the CV simply opens.
      if (story.chapter === 'asks') cv.open();
      else story = tale.callKirill(story);
    },
  };
  const talk = createTalk(sketchWorld(forest.trees), asks, isReading);
  const him = createMoving(things, grabbing, land, wantsLessMotion);
  const hands = { ...asks, repair: () => things.finishNearest(him.now) };
  const pointer = createPointer();
  const director = createDirector(camera, wantsLessMotion, set.shots, canvas);
  const program = createProgram(camera, canvas, wantsLessMotion);
  const record = createRecord();
  const hearing = createHearing(things.all, forest.trees);

  let steps = 0;
  let unseen = 0;
  const learns = createLearning(handle);
  let shown = 0;
  let isPlain = false;

  /** In the end the camera leaves him, and only when it is down again he may run on. */
  const mayRun = () => tale.isFree(story) || (tale.isFinale(story) && !director.isAbove);

  function stepThings(walker: Walker, wish: Wish): void {
    things.step(walker, grabbing.held, wish);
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
    // The camera itself still stands where it was in the last picture. After a cut that is far away.
    const eye = director.eye;
    const isBuilt = tale.isBuilt(story);
    beginning.draw(story, share);
    set.reveal(tale.isEnd(story));
    set.draw(share);
    const isHis = (tale.isAboutHim(story) || tale.isFinale(story)) && !director.isAbove;
    things.grow(eye, isHis);
    // While everybody claps nobody misses the shadows of the small things far away.
    extras.grow(eye, isHis && story.chapter !== 'enjoys');
    // First he himself: a thing wants to know where his hands are.
    visitor.draw(him.before, him.now, share, now, him.grasp, him.act);
    things.draw(isBuilt ? share : 0);
    extras.draw(isBuilt ? share : 0);
    host.draw(story, now, share, eye);
    visitor.nose.visible = set.isNoseBlue;
    visitor.view.visible = hasVisitor() && visitor.view.position.distanceTo(eye) < TINY;
    pointer.draw(share);
    handle.draw(grabbing.grip, him.now, him.act);
    if (!beginning.light(daylight, story, him.now, eye.y)) {
      // From high above one sees the shadows of the whole world.
      const near = 1 - smooth((eye.y - ALL_SHADOWS.from) / (ALL_SHADOWS.to - ALL_SHADOWS.from));
      daylight.follow(him.now.x * near, him.now.z * near, eye.y, look.isPlain);
    }
    director.draw(share, visitor.view.position);
    set.show(camera);
    beginning.write(visitor.view.position);
    joy.draw(story, now, share, visitor.view.position, camera);
    program.draw(story, share, director.isAbove);
    finale.draw(story, share, now, host.view, camera);
    scenery.draw(camera);
    // Without motion there is no wind.
    meadow.draw(camera, visitor.view.position, wantsLessMotion ? 0 : now);
    talk.draw(share);
  }

  return {
    step() {
      hearing.read({
        isMapUp: talk.isMapUp,
        isCvOpen: isReading(),
        isNote: story.chapter === 'calls',
      });
      // Behind the CV the picture stands still. Whatever is pressed there is not for the game.
      if (isReading()) return void askWish(director.him, mayRun());
      steps++;
      story = tale.tell(story, progress);
      const wish = guide?.step(story, him.now, hands) ?? askWish(director.him, mayRun());
      for (let i = hurry(story, wish); i > 1; i--) story = tale.tell(story, progress);
      if (wish.jump) story = tale.hurry(story);
      record.step(story);
      const isFree = tale.isFree(story);
      const wanted = mayRun() ? gladly(story, wish) : NO_WISH;
      him.step(story, wanted);
      const asked = him.isStunned ? NO_WISH : wanted;
      if (him.isAstray) story = tale.goAstray(story);
      if (story.chapter === 'calls' && (wantsLessMotion || tale.calledPart(story) === 1))
        cv.openAsNote();
      const walker = him.isStunned ? onTheRoad : him.now;
      if (story.chapter === 'enjoys' && story.steps === 0)
        joy.begin(steps * STEP_SECONDS, walker, record.finish(progress));
      handle.step(isFree ? grabbing : null, walker, wish, him.act);
      host.step(story, walker);
      director.step(story, him.act?.around ?? walker);
      finale.step(story);
      if (tale.isBuilt(story)) stepThings(walker, asked);
      const nearest = isFree ? things.nearest(walker) : null;
      if (isFree) unseen = countUnseen(unseen, nearest?.distance ?? 0);
      const { act } = him;
      const moment = { story, him: walker, act, grasp: grabbing.grasp, done: things.done };
      hearing.step(moment, director.isAbove);
      pointer.step(isLost(unseen) ? nearest : null, walker);
      talk.step(story, {
        walker,
        done: things.done,
        progress,
        knowsHow: learns(walker, asked),
        seconds: record.seconds,
      });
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
