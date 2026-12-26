import type { Walker } from '../../core/walk.ts';
import { HALF, toHouse } from './logic.ts';

/** The camera looks down from the front. Whoever is farther behind the house looks out over its roof. */
const FARTHEST = 4.4;
const PART = 0.2;
/** Half of him. */
const HIS_SIDE = 0.2;

/** The house stands between him and the camera. It is pulled out so far. */
export function isBehindHouse(depth: number, { x, z }: Walker): boolean {
  for (let near = PART; near < FARTHEST; near += PART) {
    const spot = toHouse(x, z + near);
    if (Math.abs(spot.x) < HALF + HIS_SIDE && spot.deep > 0 && spot.deep < depth) return true;
  }
  return false;
}
