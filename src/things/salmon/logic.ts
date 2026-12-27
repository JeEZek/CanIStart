import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';

export interface Fish {
  readonly x: number;
  readonly z: number;
  /** Where it looks, in radians. 0 is along Z. */
  readonly turn: number;
  /** Its place on the circle that it would like to swim. */
  readonly angle: number;
  readonly isAlive: boolean;
  /** Steps since it left the water, null while it swims. */
  readonly leap: number | null;
  /** Steps since it fell back into the water. */
  readonly landed: number;
}

export interface Shoal {
  readonly fish: readonly Fish[];
  /** Steps since the last fillet became a fish. */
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
const POOL = 4.3;
const REACH = 0.85;
const OVER_THE_WATER = 0.35;
const SHY = { from: 2.2, speed: 3.8 };
const FILLET = { circle: 2.8, round: 0.006, speed: 0.022 };
const ALIVE = { circle: 3.4, round: 0.013, speed: 0.055 };
const FLIGHT_SPEED = 0.025;
const STEERING = 0.14;

const createFillet = (_: unknown, i: number): Fish => {
  const angle = (i / FISH) * Math.PI * 2;
  return {
    x: Math.sin(angle) * FILLET.circle,
    z: Math.cos(angle) * FILLET.circle,
    turn: angle + Math.PI / 2,
    angle,
    isAlive: false,
    leap: null,
    landed: Number.POSITIVE_INFINITY,
  };
};

export const start: Shoal = {
  fish: Array.from({ length: FISH }, createFillet),
  joy: 0,
  isFinished: false,
};

export const isRepaired = (shoal: Shoal): boolean => shoal.joy >= PARTY || shoal.isFinished;

function stayInPool(x: number, z: number): { x: number; z: number } {
  const far = Math.max(1, Math.hypot(x, z) / POOL);
  return { x: x / far, z: z / far };
}

/** In the air it flies on and becomes what it should have been from the beginning. */
function fly(fish: Fish, leap: number): Fish {
  const x = fish.x + Math.sin(fish.turn) * FLIGHT_SPEED;
  const z = fish.z + Math.cos(fish.turn) * FLIGHT_SPEED;
  const isBack = leap + 1 >= LEAP_STEPS;
  return {
    ...fish,
    ...stayInPool(x, z),
    isAlive: fish.isAlive || leap * 2 >= LEAP_STEPS,
    leap: isBack ? null : leap + 1,
    landed: isBack ? 0 : fish.landed,
  };
}

function swim(fish: Fish, away: number, visitor: Walker): Fish {
  const { circle, round, speed } = fish.isAlive ? ALIVE : FILLET;
  const angle = fish.angle + round;
  let goX = Math.sin(angle) * circle - fish.x;
  let goZ = Math.cos(angle) * circle - fish.z;
  const slower = Math.min(1, speed / Math.max(0.001, Math.hypot(goX, goZ)));
  goX *= slower;
  goZ *= slower;
  if (away < SHY.from) {
    // Slower than he runs, so that he always catches it.
    const fear = ((1 - away / SHY.from) * SHY.speed * STEP_SECONDS) / Math.max(0.001, away);
    goX += (fish.x - visitor.x) * fear;
    goZ += (fish.z - visitor.z) * fear;
  }
  const way = Math.atan2(goX, goZ) - fish.turn;
  const turn = fish.turn + Math.atan2(Math.sin(way), Math.cos(way)) * STEERING;
  const place = stayInPool(fish.x + goX, fish.z + goZ);
  return { ...fish, ...place, turn, angle, landed: fish.landed + 1 };
}

function stepFish(fish: Fish, visitor: Walker): Fish {
  if (fish.leap !== null) return fly(fish, fish.leap);
  const away = Math.hypot(fish.x - visitor.x, fish.z - visitor.z);
  if (away < REACH && visitor.y < OVER_THE_WATER) return { ...fish, leap: 0 };
  return swim(fish, away, visitor);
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
    angle: (i / FISH) * Math.PI * 2,
    leap: one.leap ?? 0,
  });
  return { ...shoal, fish: fish.map(together), joy };
}

/** Every fillet jumps at once, wherever it swims, and comes back as a fish. */
export function finish(shoal: Shoal): Shoal {
  if (isRepaired(shoal)) return shoal;
  const jump = (one: Fish): Fish => (one.isAlive ? one : { ...one, leap: one.leap ?? 0 });
  return { ...shoal, fish: shoal.fish.map(jump), isFinished: true };
}
