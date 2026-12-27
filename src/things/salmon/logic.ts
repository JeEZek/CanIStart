import type { Walker } from '../../core/walk.ts';
import { type Fish, fly, HALF, onCircle, seenFrom, stayInPool } from './fish.ts';
import { bodyOf, jumpUp } from './leap.ts';
import { SLICE, swim } from './swim.ts';

export interface Shoal {
  readonly fish: readonly Fish[];
  /** Steps since the last slice became a fish. */
  readonly joy: number;
  /** Kirill has done it himself, so nobody has to wait until they jump together. */
  readonly isFinished: boolean;
}

export const FISH = 6;
/** When so many swim again, the others want it too. */
export const ENOUGH = 4;
/** The last fish falls back first, then all of them jump together. */
export const PARTY = 60;
const REACH = 0.85;
const OVER_THE_WATER = 0.35;
const JUMPS_AHEAD = 1.65;

const placeOf = (i: number): number => (i / FISH) * Math.PI * 2;

function createSlice(_: unknown, i: number): Fish {
  const angle = placeOf(i);
  const place = { ...onCircle(SLICE.circle, angle), turn: angle + Math.PI / 2 };
  return {
    ...place,
    angle,
    isAlive: false,
    tail: seenFrom(place, -HALF),
    nose: seenFrom(place, HALF),
    leap: null,
    landed: Number.POSITIVE_INFINITY,
  };
}

export const start: Shoal = {
  fish: Array.from({ length: FISH }, createSlice),
  joy: 0,
  isFinished: false,
};

export const isRepaired = (shoal: Shoal): boolean => shoal.joy >= PARTY || shoal.isFinished;

const isSlice = ({ isAlive, leap }: Fish): boolean => !isAlive && !leap;

const isTouched = (fish: Fish, { x, y, z }: Walker): boolean =>
  y < OVER_THE_WATER && Math.hypot(fish.x - x, fish.z - z) < REACH;

/** It jumps in the direction in which it swims. */
const leapUp = (fish: Fish): Fish => ({
  ...fish,
  leap: jumpUp(bodyOf(fish.tail, fish.nose), stayInPool(seenFrom(fish, JUMPS_AHEAD))),
});

/** One step: whoever is touched jumps out of the water, the others swim in their circle, until most of them are alive. */
export function step(shoal: Shoal, visitor: Walker): Shoal {
  const alive = shoal.fish.filter(({ isAlive }) => isAlive).length;
  const joy = alive === FISH ? shoal.joy + 1 : 0;
  const fish = shoal.fish.map((one, i): Fish => {
    if (one.leap) return fly(one, one.leap);
    // From now on they keep the same distance, however they were caught.
    if (joy === PARTY) return leapUp({ ...one, angle: placeOf(i) });
    const wantsToo = !one.isAlive && alive >= ENOUGH;
    return wantsToo || isTouched(one, visitor) ? leapUp(one) : swim(one, visitor);
  });
  return { ...shoal, fish, joy };
}

/** Every slice jumps at once, wherever it swims, and comes back as a fish. */
export const finish = (shoal: Shoal): Shoal =>
  isRepaired(shoal)
    ? shoal
    : {
        ...shoal,
        fish: shoal.fish.map((one) => (isSlice(one) ? leapUp(one) : one)),
        isFinished: true,
      };
