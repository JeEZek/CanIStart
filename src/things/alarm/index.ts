import type { Models } from '../../shared/model.ts';
import type { Thing } from '../contract.ts';
import { dogAtHome, moveDog, SEAT } from './dog.ts';
import { finish, gripOf, isRepaired, start, step } from './logic.ts';
import { OBSTACLES } from './places.ts';
import { createAlarmView } from './view.ts';

/** Somebody who is so near might take the rope, so the dog sits down and watches him. */
const NEAR = 5;

/** A fire bell with a sock in it. The visitor takes the rope and pulls until the sock flies out. */
export function createAlarm(models: Models): Thing {
  const { view, draw } = createAlarmView(models);
  let alarm = start;
  let dog = dogAtHome;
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
      alarm = step(alarm, visitor, isHeld);
      const isNear = Math.hypot(visitor.x, visitor.z) < NEAR;
      const goal = isRepaired(alarm) ? alarm.lands : isNear ? SEAT : null;
      dog = moveDog(dog, visitor, goal, isRepaired(alarm) || alarm.stretch > 0);
    },
    finish() {
      alarm = finish(alarm);
    },
    draw(share) {
      draw(alarm, dog, share);
    },
  };
}
