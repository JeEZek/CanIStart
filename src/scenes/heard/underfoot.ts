import type { Circle } from '../../core/walk.ts';
import type { NoiseName } from '../../shared/noise.ts';
import { groundAt, isInside } from '../../world/map.ts';
import { fromRoads } from '../../world/roads.ts';
import { fromSquare, pavedAt } from '../../world/square.ts';
import { HARD as HARD_EXTRAS } from '../extras.ts';
import { HARD as HARD_THINGS } from '../places.ts';

type Step = Extract<NoiseName, `step-${string}`>;

/** Here one stands on stone or steel when one stands on something. */
const HARD: readonly Circle[] = [...HARD_THINGS, ...HARD_EXTRAS];
/** So much higher than the land he stands on something that somebody has built. */
const BUILT = 0.14;
/** Higher than this one stands on a roof, and there it is of wood again. */
const ROOF = 2.6;
/** The water lies at height 0, and here his shoes are in it. */
const WET = 0.02;
/** From here on one sees more stones than grass. */
const PAVED = 0.55;

/** How a step sounds here. The white floor and everything that is built of wood or cardboard sound the same. */
export function stepAt(x: number, y: number, z: number): Step {
  if (!isInside(x, z)) return 'step-wood';
  const land = groundAt(x, z);
  const high = y - land;
  if (high > BUILT) {
    const isHard = HARD.some((one) => Math.hypot(one.x - x, one.z - z) < one.radius);
    return isHard && high < ROOF ? 'step-stone' : 'step-wood';
  }
  if (land < WET) return 'step-water';
  if (pavedAt(fromSquare(x, z)) > PAVED) return 'step-stone';
  return fromRoads(x, z) < 0 ? 'step-path' : 'step-grass';
}
