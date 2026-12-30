import type { Land } from '../../core/walk.ts';
import type { Models } from '../../shared/model.ts';
import type { Thing } from '../contract.ts';
import { actOf } from './act.ts';
import { asleep, step as stepRescue } from './crew/rescue.ts';
import { dogAtHome, moveDog } from './dog.ts';
import { finish, gripOf, isRepaired, start, step } from './logic.ts';
import { OBSTACLES } from './places.ts';
import { createAlarmView } from './view.ts';

/** A fire bell with a sock in it. The visitor hangs on the sock and swings until it flies out, and then the firemen wake up. */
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
    get act() {
      return actOf(alarm);
    },
    step(visitor, isHeld, wish) {
      alarm = step(alarm, visitor, isHeld, wish, heightAt);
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
