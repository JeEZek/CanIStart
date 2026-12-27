import type { Models } from '../../shared/model.ts';
import type { Thing } from '../contract.ts';
import { dogAtHome, moveDog } from './dog.ts';
import { finish, gripOf, isRepaired, start, step } from './logic.ts';
import { OBSTACLES } from './places.ts';
import { createAlarmView } from './view.ts';

/** A fire bell with a sock in it. The visitor pulls the rope until the sock flies out. */
export function createAlarm(models: Models): Thing {
  const { view, draw } = createAlarmView(models);
  let alarm = start;
  let dog = dogAtHome;
  let steps = 0;
  return {
    view,
    obstacles: OBSTACLES,
    get isRepaired() {
      return isRepaired(alarm);
    },
    get grip() {
      return gripOf(alarm);
    },
    step(visitor, isHeld) {
      steps++;
      alarm = step(alarm, visitor, isHeld);
      dog = moveDog(dog, isRepaired(alarm));
    },
    finish() {
      alarm = finish(alarm);
    },
    draw(share) {
      draw(alarm, dog, steps, share);
    },
  };
}
