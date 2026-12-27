import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { type Fish, follow, HALF, onCircle, seenFrom, stayInPool, steer } from './fish.ts';

/** How large its circle is, how fast it would like to go around, and how fast it swims at most. */
export const SLICE = { circle: 3.5, round: 0.0025, speed: 0.022 };
const ALIVE = { circle: 2.4, round: 0.013, speed: 0.055 };
/** The nearest slice notices him from here and comes closer to look at him, but never quite to him. */
const CURIOUS = { from: 6.5, stays: 2.7, looks: 0.004 };
/** Meanwhile it sticks its tail out of the water and waves with it, so that he knows which one to take. */
const WAVES = { high: 0.48, far: 0.16, inwards: 0.14, haste: 64 };
/** From here it gets out of his way, but slower than he runs, so that he always catches it. */
const SHY = { from: 2.2, speed: 3.8 };
const STEERING = 0.14;

/** One step in the water. Nobody holds it, but it may be the `next` one that he can take. */
export function swim(fish: Fish, visitor: Walker, isNext: boolean): Fish {
  const { circle, round, speed } = fish.isAlive ? ALIVE : SLICE;
  const far = Math.hypot(fish.x - visitor.x, fish.z - visitor.z);
  const away = Math.atan2(fish.x - visitor.x, fish.z - visitor.z);
  const isCurious = isNext && far < CURIOUS.from;

  const angle = fish.angle + round;
  const goal = isCurious
    ? seenFrom({ x: visitor.x, z: visitor.z, turn: away }, CURIOUS.stays)
    : onCircle(circle, angle);
  const way = Math.hypot(goal.x - fish.x, goal.z - fish.z) || 1;
  const fear = Math.max(0, 1 - far / SHY.from);
  const swims = Math.min(1, speed / way) * (1 - fear);
  const flees = SHY.speed * fear * STEP_SECONDS;
  const goX = (goal.x - fish.x) * swims + Math.sin(away) * flees;
  const goZ = (goal.z - fish.z) * swims + Math.cos(away) * flees;

  const { x, z } = stayInPool({ x: fish.x + goX, y: 0, z: fish.z + goZ });
  const looks = isCurious ? CURIOUS.looks : 0;
  const ahead = Math.atan2(goX - Math.sin(away) * looks, goZ - Math.cos(away) * looks);
  const place = { x, z, turn: steer(fish.turn, ahead, STEERING) };
  // Only while it looks at him. When it flees one would see its grey skin from below.
  const waves = isCurious ? Math.max(0, -Math.cos(place.turn - away)) : 0;
  const aside = Math.sin(angle * WAVES.haste) * WAVES.far;
  const tail = seenFrom(place, WAVES.inwards * waves - HALF, aside * waves, WAVES.high * waves);
  return {
    ...fish,
    ...place,
    angle,
    tail: follow(fish.tail, tail),
    nose: follow(fish.nose, seenFrom(place, HALF)),
    landed: fish.landed + 1,
  };
}
