import type { Walker } from '../../core/walk.ts';
import { type Fish, onCircle, seenFrom, stayInPool } from './fish.ts';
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
export const LEAP_STEPS = 66;
/** The last fish falls back first, then all of them jump together. */
export const PARTY = 60;
const REACH = 0.85;
const OVER_THE_WATER = 0.35;
const FLIGHT_SPEED = 0.025;

const placeOf = (i: number): number => (i / FISH) * Math.PI * 2;

function createSlice(_: unknown, i: number): Fish {
  const angle = placeOf(i);
  return {
    ...onCircle(SLICE.circle, angle),
    turn: angle + Math.PI / 2,
    angle,
    isAlive: false,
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

/** In the air it flies on and becomes what it should have been from the beginning. */
function fly(fish: Fish, leap: number): Fish {
  const isBack = leap + 1 >= LEAP_STEPS;
  return {
    ...fish,
    ...stayInPool(seenFrom(fish, FLIGHT_SPEED)),
    isAlive: fish.isAlive || leap * 2 >= LEAP_STEPS,
    leap: isBack ? null : leap + 1,
    landed: isBack ? 0 : fish.landed,
  };
}

function stepFish(fish: Fish, visitor: Walker): Fish {
  if (fish.leap !== null) return fly(fish, fish.leap);
  const away = Math.hypot(fish.x - visitor.x, fish.z - visitor.z);
  if (away < REACH && visitor.y < OVER_THE_WATER) return { ...fish, leap: 0 };
  return swim(fish, visitor);
}

/** One step: whoever is touched jumps out of the water, the others swim in their circle, until most of them are alive. */
export function step(shoal: Shoal, visitor: Walker): Shoal {
  const alive = shoal.fish.filter(({ isAlive }) => isAlive).length;
  const joy = alive === FISH ? shoal.joy + 1 : 0;
  const wantToo = (one: Fish): Fish =>
    alive < ENOUGH || one.isAlive ? one : { ...one, leap: one.leap ?? 0 };
  const fish = shoal.fish.map((one) => wantToo(stepFish(one, visitor)));
  if (joy !== PARTY) return { ...shoal, fish, joy };
  // From now on they keep the same distance, however they were caught.
  const together = (one: Fish, i: number): Fish => ({
    ...one,
    angle: placeOf(i),
    leap: one.leap ?? 0,
  });
  return { ...shoal, fish: fish.map(together), joy };
}

/** Every slice jumps at once, wherever it swims, and comes back as a fish. */
export function finish(shoal: Shoal): Shoal {
  if (isRepaired(shoal)) return shoal;
  const jump = (one: Fish): Fish => (one.isAlive ? one : { ...one, leap: one.leap ?? 0 });
  return { ...shoal, fish: shoal.fish.map(jump), isFinished: true };
}
