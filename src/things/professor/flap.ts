import { STEP_SECONDS } from '../../core/steps.ts';

const PULL = 130;
const BRAKE = 7;

/** Something light that hangs on a fold and swings after everything that moves it. All angles in radians. */
interface Flap {
  /** One step towards this angle. `shake` is how much faster the sheet has become that carries it. */
  step(goal: number, shake: number): void;
  /** Where it is between the last two steps. */
  at(share: number): number;
}

export function createFlap(): Flap {
  let before = 0;
  let now = 0;
  let speed = 0;
  return {
    step(goal, shake) {
      before = now;
      speed += ((goal - now) * PULL - speed * BRAKE) * STEP_SECONDS + shake;
      now += speed * STEP_SECONDS;
    },
    at: (share) => before + (now - before) * share,
  };
}
