import type { Act } from '../../core/act.ts';
import { EMPTY_HANDS, type Grasp } from '../../core/grab.ts';
import { RUN_SPEED, type Walker } from '../../core/walk.ts';
import { createActing } from './deeds/index.ts';
import { fly, land, run, STEP_LENGTH, stand, wonder } from './moves.ts';
import { createPose, mixPose, type Pose } from './pose.ts';
import { createPulling } from './pulling.ts';
import { towards } from './towards.ts';

/** So fast he changes from one movement to another, per second. */
const HASTE = { flies: 16, lands: 7, wonders: 6, leans: 8 };
/** Who stands still for so long scratches his head for a while. */
const WONDERS = { after: 1.2, every: 7, seconds: 3.6 };
/** After a longer pause he does not catch up. */
const LONGEST_PAUSE = 0.1;
/** On its way up to his hair the arm goes around his head. */
const AROUND_HIS_HEAD = 0.9;
const LEANS = { most: 0.28, perTurn: 2.2 };

interface Mood {
  /** What the walker does right now, softly mixed with what he did before. `wonders` says that he scratches his head in any case. */
  pose(
    before: Walker,
    now: Walker,
    share: number,
    seconds: number,
    wonders: boolean,
    grasp?: Grasp,
    act?: Act | null,
  ): Pose;
}

/** Decides from the steps of the game how his body moves. */
export function createMood(): Mood {
  const shown = createPose();
  const other = createPose();
  let last = 0;
  let stoodSince = 0;
  let flies = 0;
  let falls = 0;
  let lands = 0;
  let ponders = 0;
  let leans = 0;
  const pull = createPulling();
  const show = createActing();
  return {
    pose(before, now, share, seconds, wonders, grasp = EMPTY_HANDS, act = null) {
      const passed = Math.min(LONGEST_PAUSE, Math.max(0, seconds - last));
      last = seconds;
      const isInTheAir = now.rise !== 0;
      const speed = Math.min(1, Math.hypot(now.speedX, now.speedZ) / RUN_SPEED);
      if (isInTheAir || speed > 0.05 || grasp.goal || grasp.fallen > 0 || act) stoodSince = seconds;
      const stood = seconds - stoodSince - WONDERS.after;
      const isPuzzled = wonders || (stood > 0 && stood % WONDERS.every < WONDERS.seconds);

      if (isInTheAir) falls = now.rise;
      else if (falls < 0) {
        lands = Math.min(1, -falls / 5);
        falls = 0;
      }
      flies = towards(flies, isInTheAir ? 1 : 0, HASTE.flies, passed);
      lands = towards(lands, 0, HASTE.lands, passed);
      ponders = towards(ponders, isPuzzled && !isInTheAir ? 1 : 0, HASTE.wonders, passed);

      stand(shown, seconds);
      wonder(other, seconds);
      const scratches = ponders * (1 - speed);
      mixPose(shown, other, scratches);
      shown.left.out += AROUND_HIS_HEAD * Math.sin(scratches * Math.PI);
      const way = before.way + (now.way - before.way) * share;
      run(other, (way / STEP_LENGTH) * Math.PI);
      mixPose(shown, other, speed);
      fly(other, now.rise, seconds);
      mixPose(shown, other, flies);
      land(shown, lands * (1 - 0.6 * speed));

      const turned = Math.atan2(Math.sin(now.turn - before.turn), Math.cos(now.turn - before.turn));
      const lean = Math.min(LEANS.most, Math.max(-LEANS.most, turned * LEANS.perTurn));
      leans = towards(leans, lean * speed, HASTE.leans, passed);
      shown.hips.tip -= leans;
      pull(shown, now, grasp, passed);
      show(shown, act, seconds, passed);
      return shown;
    },
  };
}
