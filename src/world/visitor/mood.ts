import { RUN_SPEED, type Walker } from '../../core/walk.ts';
import { fly, run, stand, wonder } from './moves.ts';
import { createPose, mixPose, type Pose } from './pose.ts';

/** One step of his legs is so long. */
const STEP_LENGTH = 0.7;
/** So fast he changes from one movement to another, per second. */
const HASTE = { flies: 16, wonders: 6 };
/** After a longer pause he does not catch up. */
const LONGEST_PAUSE = 0.1;
/** On its way up to his hair the arm goes around his head. */
const AROUND_HIS_HEAD = 0.9;

/** One picture closer to the goal, equally fast on every screen. */
const towards = (from: number, to: number, haste: number, passed: number) =>
  from + (to - from) * (1 - Math.exp(-haste * passed));

interface Mood {
  /** What the walker does right now, softly mixed with what he did before. If he `wonders`, he scratches his head. */
  pose(before: Walker, now: Walker, share: number, seconds: number, wonders: boolean): Pose;
}

/** Decides from the steps of the game how his body moves. */
export function createMood(): Mood {
  const shown = createPose();
  const other = createPose();
  let last = 0;
  let flies = 0;
  let ponders = 0;
  return {
    pose(before, now, share, seconds, wonders) {
      const passed = Math.min(LONGEST_PAUSE, Math.max(0, seconds - last));
      last = seconds;
      const isInTheAir = now.rise !== 0;
      const speed = Math.min(1, Math.hypot(now.speedX, now.speedZ) / RUN_SPEED);
      flies = towards(flies, isInTheAir ? 1 : 0, HASTE.flies, passed);
      ponders = towards(ponders, wonders && !isInTheAir ? 1 : 0, HASTE.wonders, passed);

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
      return shown;
    },
  };
}
