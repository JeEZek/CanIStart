import type { Land } from '../../core/walk.ts';
import type { Models } from '../../shared/model.ts';
import type { Thing } from '../contract.ts';
import { asleep, step as stepRescue } from './crew/rescue.ts';
import { dogAtHome, moveDog, SEAT } from './dog.ts';
import { finish, gripOf, isRepaired, start, step } from './logic.ts';
import { OBSTACLES } from './places.ts';
import { createAlarmView } from './view.ts';

/** Somebody who is so near might take the rope, so the dog sits down and watches him. */
const NEAR = 5;

/** A fire bell with a sock in it. The visitor takes the rope and pulls until the sock flies out, and then the firemen wake up. */
export function createAlarm(models: Models, heightAt: Land['heightAt'] = () => 0): Thing {
  const { view, draw } = createAlarmView(models, heightAt);
  let alarm = start;
  let rescue = asleep;
  let before = asleep;
  let dog = dogAtHome;
  let far = 0;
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
      before = rescue;
      if (isRepaired(alarm)) rescue = stepRescue(rescue, visitor);
      far = Math.hypot(visitor.x, visitor.z);
      const goal = isRepaired(alarm) ? alarm.lands : far < NEAR ? SEAT : null;
      dog = moveDog(dog, visitor, goal, isRepaired(alarm) || alarm.stretch > 0);
    },
    finish() {
      alarm = finish(alarm);
    },
    draw(share) {
      draw({ alarm, before, rescue, dog, far }, share);
    },
  };
}
