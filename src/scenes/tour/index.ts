import { TRAIL_POINTS } from '../../world/trail.ts';
import type { Guide } from '../guide.ts';
import { createPlan } from './plan.ts';

/** The game plays by itself. Open the page with ?tour to see it. Escape stops it. */
export function openTour(): Guide {
  const plan = createPlan(TRAIL_POINTS);
  addEventListener('keydown', ({ code }) => code === 'Escape' && plan.stop());
  return plan;
}
