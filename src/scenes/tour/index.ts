import type { Stage } from '../../core/stage.ts';
import { showSheet } from '../../ui/sheet.ts';
import { TRAIL_POINTS } from '../../world/trail.ts';
import type { Guide } from '../guide.ts';
import { describeDevice } from './device.ts';
import { createPlan } from './plan.ts';
import { Stopwatch } from './speed.ts';
import * as texts from './texts.ts';

/**
 * The game plays by itself, and in the end a sheet says how smooth it was. Open the page with ?tour to see it.
 * Escape stops it.
 */
export function openTour(stage: Stage): Guide {
  const plan = createPlan(TRAIL_POINTS);
  const watch = new Stopwatch();
  addEventListener('keydown', ({ code }) => code === 'Escape' && plan.stop());

  const finish = () => {
    const speeds = watch.speeds;
    const device = describeDevice(stage);
    showSheet(texts.sheetOf({ ...speeds, ...device }));
  };

  // It is asked before the loop of the game, so the time belongs to the part that the last picture has shown.
  requestAnimationFrame(function note(now) {
    watch.take(now, plan.part);
    if (plan.isOver) finish();
    else requestAnimationFrame(note);
  });
  return plan;
}
