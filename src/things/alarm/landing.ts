import type { Point } from '../../core/grab.ts';
import type { Walker } from '../../core/walk.ts';
import type { Way } from './spring.ts';

/** So far he falls, so far beside him the sock comes down, and so much nearer to the camera. In front of the bell there is always room. */
const LANDS = { falls: 0.6, beside: 1.9, nearer: 1, least: 0.6 };
/** Behind the bell there is only room between the bed and the house. */
const BACK = { from: -0.4, wide: 0.9, z: -4.4 };

/** The sock flies over his head and comes down where one sees both of them. `away` is where he has pulled, 1 long. */
export function landingOf({ x, y, z }: Walker, away: Way): Point {
  if (away.z < BACK.from) return { x: Math.min(BACK.wide, Math.max(-BACK.wide, x)), y, z: BACK.z };
  const { falls, beside, nearer, least } = LANDS;
  return {
    x: x + away.x * falls + (away.x < 0 ? -beside : beside),
    y,
    z: Math.max(least, z + away.z * falls + nearer),
  };
}
