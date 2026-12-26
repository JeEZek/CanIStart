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
}

export interface Shoal {
  readonly fish: readonly Fish[];
}

export const FISH = 6;
export const LEAP_STEPS = 66;
const POOL = 4.3;
const REACH = 0.85;
const OVER_THE_WATER = 0.35;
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
  };
};

export const start: Shoal = { fish: Array.from({ length: FISH }, createFillet) };

export const isRepaired = (shoal: Shoal): boolean => shoal.fish.every(({ isAlive }) => isAlive);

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
  };
}

function swim(fish: Fish): Fish {
  const { circle, round, speed } = fish.isAlive ? ALIVE : FILLET;
  const angle = fish.angle + round;
  let goX = Math.sin(angle) * circle - fish.x;
  let goZ = Math.cos(angle) * circle - fish.z;
  const slower = Math.min(1, speed / Math.max(0.001, Math.hypot(goX, goZ)));
  goX *= slower;
  goZ *= slower;
  const way = Math.atan2(goX, goZ) - fish.turn;
  const turn = fish.turn + Math.atan2(Math.sin(way), Math.cos(way)) * STEERING;
  const place = stayInPool(fish.x + goX, fish.z + goZ);
  return { ...fish, ...place, turn, angle };
}

function stepFish(fish: Fish, visitor: Walker): Fish {
  if (fish.leap !== null) return fly(fish, fish.leap);
  const away = Math.hypot(fish.x - visitor.x, fish.z - visitor.z);
  return away < REACH && visitor.y < OVER_THE_WATER ? { ...fish, leap: 0 } : swim(fish);
}

/** One step: whoever is touched jumps out of the water, the others swim in their circle. */
export const step = (shoal: Shoal, visitor: Walker): Shoal => ({
  fish: shoal.fish.map((one) => stepFish(one, visitor)),
});
