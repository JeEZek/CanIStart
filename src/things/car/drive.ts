import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { isInItsRoom, RADIUS } from './road.ts';
import { ROUND, type Rolling, wayOf } from './rolling.ts';

/** How the car drives as soon as its wheels are round. */
export interface Driving extends Rolling {
  /** So many meters it has driven by itself. */
  readonly far: number;
}

/** Once around the ring. */
export const LAP = 2 * Math.PI * RADIUS;
/** Everything here is in meters and seconds. Happy as it is, first it hurries, and then it takes its time for ever. */
const HURRIES = { speed: 7.5, until: 2 * LAP };
const STROLLS = 2.3;
/** So quickly it gets faster, and so quickly it slows down. */
const GAINS = { road: 11, brakes: 5 };

/** How many meters per second it drives after one more step. */
function paceOf({ speed, far }: Driving): number {
  const now = Math.max(0, -wayOf(speed, ROUND));
  const calm = far < HURRIES.until ? HURRIES.speed : STROLLS;
  const slower = now - GAINS.brakes * STEP_SECONDS;
  return Math.min(now + GAINS.road * STEP_SECONDS, Math.max(slower, calm));
}

/** One step of a car with round wheels. `him` is the visitor on the unrolled road. */
export function driveOn(car: Driving, him: Walker): Driving {
  const pace = paceOf(car);
  const moved = pace * STEP_SECONDS;
  // It waits for whoever stands before it.
  if (isInItsRoom({ x: him.x + moved, z: him.z })) return { ...car, speed: 0, hit: 0 };
  return {
    way: car.way - moved,
    rolled: car.rolled - moved / wayOf(1, ROUND),
    speed: -pace / wayOf(1, ROUND),
    grinds: car.grinds,
    hit: 0,
    far: car.far + moved,
  };
}
