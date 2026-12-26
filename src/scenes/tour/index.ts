import { showSheet } from '../../ui/sheet.ts';
import { TRAIL_POINTS } from '../../world/trail.ts';
import type { Guide } from '../guide.ts';
import { createPlan } from './plan.ts';
import { Stopwatch } from './speed.ts';
import * as texts from './texts.ts';

/**
 * The game plays by itself, and in the end a sheet says how smooth it was. Open the page with ?tour to see it.
 * Escape stops it.
 */
export function openTour(): Guide {
  const plan = createPlan(TRAIL_POINTS);
  const watch = new Stopwatch();
  addEventListener('keydown', ({ code }) => code === 'Escape' && plan.stop());

  requestAnimationFrame(function note(now) {
    watch.take(now);
    if (plan.isOver) showSheet(texts.sheetOf(watch.speed));
    else requestAnimationFrame(note);
  });
  return plan;
}
