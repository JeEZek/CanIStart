import type { Thing } from '../contract.ts';
import { finish, isRepaired, start, step } from './logic.ts';
import { OBSTACLES } from './places.ts';
import { createAlarmView } from './view.ts';

/** A fire bell with a sock in it. The visitor jumps below it and pulls until the sock flies out. */
export function createAlarm(): Thing {
  const { view, draw } = createAlarmView();
  let alarm = start;
  let steps = 0;
  return {
    view,
    obstacles: OBSTACLES,
    get isRepaired() {
      return isRepaired(alarm);
    },
    step(visitor) {
      steps++;
      alarm = step(alarm, visitor);
    },
    finish() {
      alarm = finish(alarm);
    },
    draw(share) {
      draw(alarm, steps, share);
    },
  };
}
