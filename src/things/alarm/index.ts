import type { Land } from '../../core/walk.ts';
import type { Models } from '../../shared/model.ts';
import type { Thing } from '../contract.ts';
import { asleep, step as stepRescue } from './crew/rescue.ts';
import { dogAtHome, moveDog } from './dog.ts';
import { OBSTACLES } from './places.ts';
import { finish, gripOf, isRepaired, start, step } from './pulling.ts';
import { createAlarmView } from './view.ts';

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
      dog = moveDog(dog, visitor, rescue);
      far = Math.hypot(visitor.x, visitor.z);
    },
    finish() {
      alarm = finish(alarm);
    },
    draw(share) {
      draw({ alarm, before, rescue, dog, far }, share);
    },
  };
}
