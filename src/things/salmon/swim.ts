import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { type Fish, follow, HALF, onCircle, seenFrom, stayInPool, steer } from './fish.ts';

/** How large its circle is, how fast it would like to go around, and how fast it swims at most. */
export const SLICE = { circle: 3.5, round: 0.0025, speed: 0.022 };
const ALIVE = { circle: 2.4, round: 0.013, speed: 0.055 };
/** From here it gets out of his way, but slower than he runs, so that he always catches it. */
const SHY = { from: 2.2, speed: 3.8 };
const STEERING = 0.14;

/** One step on its circle. Nobody holds it. */
export function swim(fish: Fish, visitor: Walker): Fish {
  const { circle, round, speed } = fish.isAlive ? ALIVE : SLICE;
  const far = Math.hypot(fish.x - visitor.x, fish.z - visitor.z);
  const away = Math.atan2(fish.x - visitor.x, fish.z - visitor.z);

  const angle = fish.angle + round;
  const goal = onCircle(circle, angle);
  const way = Math.hypot(goal.x - fish.x, goal.z - fish.z) || 1;
  const fear = Math.max(0, 1 - far / SHY.from);
  const swims = Math.min(1, speed / way) * (1 - fear);
  const flees = SHY.speed * fear * STEP_SECONDS;
  const goX = (goal.x - fish.x) * swims + Math.sin(away) * flees;
  const goZ = (goal.z - fish.z) * swims + Math.cos(away) * flees;

  const { x, z } = stayInPool({ x: fish.x + goX, y: 0, z: fish.z + goZ });
  const place = { x, z, turn: steer(fish.turn, Math.atan2(goX, goZ), STEERING) };
  return {
    ...fish,
    ...place,
    angle,
    tail: follow(fish.tail, seenFrom(place, -HALF)),
    nose: follow(fish.nose, seenFrom(place, HALF)),
    landed: fish.landed + 1,
  };
}
