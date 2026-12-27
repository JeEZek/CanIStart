import type { Grip } from '../../core/grab.ts';
import type { Walker } from '../../core/walk.ts';
import { fight, LEASH } from './fight.ts';
import { type Fish, fly, HALF, onCircle, seenFrom, stayInPool } from './fish.ts';
import { bodyOf, jumpUp } from './leap.ts';
import { SLICE, swim } from './swim.ts';

export interface Shoal {
  readonly fish: readonly Fish[];
  /** The slice that the visitor can take or holds. */
  readonly chosen: number;
  /** For so many steps he has been holding it. */
  readonly held: number;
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
/** Another slice must be so much nearer before he takes that one instead. */
const PREFERS = 1;
/** Before he holds it he has to come closer than later, or his arms would be too long. Nothing is stretched yet. */
const TAKES = { free: 0.2, most: 3 };
/** The hint must hide neither the slice nor him. So it hangs over the slice, and as soon as he holds it, at his feet. */
const HINT = { high: 0.95, feet: -0.26 };
/** So many steps of hard pulling the first slice needs, and every other one more than the last. */
const PATIENCE = { first: 48, more: 9 };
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
    tired: 0,
    leap: null,
    landed: Number.POSITIVE_INFINITY,
  };
}

export const start: Shoal = {
  fish: Array.from({ length: FISH }, createSlice),
  chosen: 0,
  held: 0,
  joy: 0,
  isFinished: false,
};

export const isRepaired = (shoal: Shoal): boolean => shoal.joy >= PARTY || shoal.isFinished;

const isSlice = ({ isAlive, leap }: Fish): boolean => !isAlive && !leap;
const pulledOut = ({ fish }: Shoal): number => fish.filter((one) => !isSlice(one)).length;

export function gripOf(shoal: Shoal): Grip | null {
  const slice = shoal.fish[shoal.chosen];
  if (!slice || !isSlice(slice)) return null;
  const { x, z, tail } = slice;
  const isHeld = shoal.held > 0;
  return {
    at: { ...tail, y: isHeld ? HINT.feet : HINT.high },
    root: { x, y: 0, z },
    ...(isHeld ? LEASH : TAKES),
    isSoft: pulledOut(shoal) < ENOUGH - 1,
  };
}

/**
 * The nearest slice. He does not change his mind for a few steps, so the hint above it does not jump around.
 * While a slice flies there is none, because everybody has to see how it becomes a fish.
 */
function choose({ fish, chosen }: Shoal, { x, z }: Walker): number {
  let best = -1;
  let least = fish.some(({ isAlive, leap }) => leap && !isAlive) ? 0 : Number.POSITIVE_INFINITY;
  fish.forEach((one, i) => {
    const away = Math.hypot(one.x - x, one.z - z) - (i === chosen ? PREFERS : 0);
    if (!isSlice(one) || away >= least) return;
    best = i;
    least = away;
  });
  return best;
}

/** It jumps in the direction in which it swims. */
const leapUp = (fish: Fish): Fish => ({
  ...fish,
  leap: jumpUp(bodyOf(fish.tail, fish.nose), stayInPool(seenFrom(fish, JUMPS_AHEAD))),
});

/** One step. If he holds a slice, it is always the chosen one. */
export function step(shoal: Shoal, visitor: Walker, isHeld: boolean): Shoal {
  const held = isHeld ? shoal.held + 1 : 0;
  const chosen = isHeld ? shoal.chosen : choose(shoal, visitor);
  const patience = PATIENCE.first + PATIENCE.more * pulledOut(shoal);
  const alive = shoal.fish.filter(({ isAlive }) => isAlive).length;
  const joy = alive === FISH ? shoal.joy + 1 : 0;

  const fish = shoal.fish.map((one, i): Fish => {
    if (one.leap) return fly(one, one.leap);
    // From now on they keep the same distance, however they were caught.
    if (joy === PARTY) return leapUp({ ...one, angle: placeOf(i) });
    if (!one.isAlive && alive >= ENOUGH) return leapUp(one);
    if (i !== chosen || !isHeld) return swim(one, visitor);
    const pulled = fight(one, visitor, held, patience);
    return pulled.tired < 1 ? pulled : leapUp(pulled);
  });
  return { ...shoal, fish, chosen, held, joy };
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
