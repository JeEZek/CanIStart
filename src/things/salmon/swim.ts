import type { Point } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { type Fish, follow, HALF, onCircle, seenFrom, stayInPool, steer } from './fish.ts';

/** How large its circle is, how fast it would like to go around, and how fast it swims at most. */
export const SLICE = { circle: 3.5, round: 0.0025, speed: 0.022 };
export const ALIVE = { circle: 2.4, round: 0.013, speed: 0.055 };
/** The nearest slice notices him from here and comes closer to look at him, but never quite to him. */
const CURIOUS = { from: 6.5, stays: 2.7, looks: 0.004 };
/** Meanwhile it sticks its tail out of the water and waves with it, so that he knows which one to take. */
const WAVES = { high: 0.48, far: 0.16, inwards: 0.14, haste: 64 };
/** From here it gets out of his way, but slower than he runs, so that he always catches it. */
const SHY = { from: 2.2, speed: 3.8 };
/** Whoever comes so near without taking it frightens it: it darts ahead with a splash and calms down again. */
const FRIGHT = { from: 1, darts: 2.6, calms: 0.95 };
const OVER_THE_WATER = 0.35;
const STEERING = 0.14;
/** Everyone needs so much room around its middle, and gives way softly. */
const ROOM = { wide: 1.2, softly: 0.08 };

/**
 * One step in the water. Nobody holds it, but it may be the `next` one that he can take.
 * `other` is the visitor, or his fight with another slice.
 */
export function swim(fish: Fish, other: Point, isNext: boolean): Fish {
  const { circle, round, speed } = fish.isAlive ? ALIVE : SLICE;
  const far = Math.hypot(fish.x - other.x, fish.z - other.z);
  const away = Math.atan2(fish.x - other.x, fish.z - other.z);
  const isTouched = far < FRIGHT.from && other.y < OVER_THE_WATER;
  const fright = isTouched && fish.fright < 0.5 ? 1 : fish.fright * FRIGHT.calms;
  const isCurious = isNext && far < CURIOUS.from;

  const angle = fish.angle + round;
  const goal = isCurious
    ? seenFrom({ x: other.x, z: other.z, turn: away }, CURIOUS.stays)
    : onCircle(circle, angle);
  const way = Math.hypot(goal.x - fish.x, goal.z - fish.z) || 1;
  const fear = Math.max(0, 1 - far / SHY.from);
  const swims = Math.min(1, speed / way) * (1 - fear);
  const flees = SHY.speed * fear * STEP_SECONDS;
  const darts = FRIGHT.darts * fright * STEP_SECONDS;
  const goX = (goal.x - fish.x) * swims + Math.sin(away) * flees + Math.sin(fish.turn) * darts;
  const goZ = (goal.z - fish.z) * swims + Math.cos(away) * flees + Math.cos(fish.turn) * darts;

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
    fright,
    tail: follow(fish.tail, tail),
    nose: follow(fish.nose, seenFrom(place, HALF)),
    landed: fish.landed + 1,
  };
}

/** Nobody swims through anybody else. */
export const makeRoom = (all: readonly Fish[]): readonly Fish[] =>
  all.map((fish) => {
    if (fish.leap) return fish;
    let { x, z } = fish;
    for (const other of all) {
      const far = Math.hypot(fish.x - other.x, fish.z - other.z);
      if (other.leap || far === 0 || far >= ROOM.wide) continue;
      const push = (ROOM.wide / far - 1) * ROOM.softly;
      x += (fish.x - other.x) * push;
      z += (fish.z - other.z) * push;
    }
    return { ...fish, x, z };
  });
