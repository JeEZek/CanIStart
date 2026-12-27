import { type Grip, handsOf, type Point, stretchOf } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { STILL, type Walker } from '../../core/walk.ts';
import { CRUST, OUT } from './layout.ts';
import { follow, REST, type Spring, swing } from './spring.ts';

/** The bottle rolls only towards the camera and back. */
export interface Bottle {
  readonly z: number;
  readonly speed: number;
}

export interface Pizza {
  /** Where hands hold the orange crust: at the table, away from it, or on its way back. */
  readonly crust: Spring;
  /** How far the table has come after him. */
  readonly table: Spring;
  /** He holds the slice. If he held it when the last thread tore, he has it. */
  readonly isHeld: boolean;
  /** How much of the glue has given up, from 0 to 1. It never gets better again. */
  readonly worn: number;
  readonly him: Walker;
  readonly steps: number;
  /** Steps since the last thread tore. */
  readonly stepsTorn: number;
  readonly bottle: Bottle;
}

export const THREADS = 4;
/** The bottle needs so many steps to fall from the table to the ground. */
export const FALL_STEPS = 34;
/** On the ground it lies between these two places. */
export const BOTTLE_X = { from: 1.9, to: 3.5 };

/** The next thread says how far he gets with the slice, and each one is longer than the one before. */
const LEASH = { free: 0.3, most: 1.45, longer: 0.85 };
/**
 * Where his hands do not reach the crust, he notices it from so much farther away. But he has to stand in front of this
 * line, else the table, a guest or the sign is in his way.
 */
const SEES = { from: 2.8, more: 1.6, line: 0.6 };
/** The part of the glue that gives up in one step when he pulls as hard as he can. */
const WEARS = 0.17 * STEP_SECONDS;
/** The crust wants to be taken: how high it lifts itself, how far it goes up and down, and how fast. */
const BECKONS = { high: 0.12, far: 0.08, haste: 0.085 };
/** How the slice snaps back to the table, and how the table rocks. */
const SNAPS = { pull: 90, brake: 13 };
const ROCKS = { pull: 150, brake: 7 };
/** So far the table comes after him at most. */
export const DRAGS = 0.55;
const ROLL = { near: 1.9, far: 4.3, start: 0.07, slows: 0.97, kick: 0.09, reach: 0.65, high: 0.6 };

export const start: Pizza = {
  crust: { at: CRUST, speed: REST.speed },
  table: REST,
  isHeld: false,
  worn: 0,
  him: { ...STILL, z: 9 },
  steps: 0,
  stepsTorn: 1000,
  bottle: { z: ROLL.near, speed: ROLL.start },
};

export const isRepaired = ({ worn }: Pizza): boolean => worn >= 1;

/** The threads between his slice and the table that still hold. */
export const threadsLeft = ({ worn }: Pizza): number => Math.ceil((1 - worn) * THREADS);

const farFromCrust = ({ x, z }: Walker): number => Math.hypot(x - CRUST.x, z - CRUST.z);

export function gripOf(pizza: Pizza): Grip | null {
  const { crust, isHeld, him } = pizza;
  if (isRepaired(pizza) || (!isHeld && him.z < SEES.line)) return null;
  const more = (THREADS - threadsLeft(pizza)) * LEASH.longer;
  const sooner = farFromCrust(him) > SEES.from ? SEES.more : 0;
  return {
    at: crust.at,
    root: CRUST,
    free: isHeld ? LEASH.free + more : sooner,
    most: LEASH.most + more,
  };
}

/** It rolls out, and whoever runs into it kicks it on. */
function roll({ z, speed }: Bottle, visitor: Walker): Bottle {
  const away = z - visitor.z;
  const isBeside = visitor.x > BOTTLE_X.from - 0.2 && visitor.x < BOTTLE_X.to + 0.2;
  const isKicked = isBeside && visitor.y < ROLL.high && Math.abs(away) < ROLL.reach;
  const now = isKicked ? Math.sign(away || 1) * ROLL.kick : speed * ROLL.slows;
  const next = z + now;
  if (next < ROLL.near || next > ROLL.far) return { z, speed: 0 };
  return { z: next, speed: now };
}

/** The place of the crust when nobody holds it. Without the glue the slice slips back into the pizza. */
function homeOf(pizza: Pizza): Point {
  if (isRepaired(pizza)) return { ...CRUST, z: CRUST.z - OUT };
  const { high, far, haste } = BECKONS;
  return { ...CRUST, y: CRUST.y + high + Math.sin(pizza.steps * haste) * far };
}

/** In his hands it goes with him, otherwise it swings back to its place. The slice that he has torn off is his. */
function moveCrust(pizza: Pizza, hands: Point | null): Spring {
  if (hands) return follow(pizza.crust, hands);
  return pizza.isHeld ? pizza.crust : swing(pizza.crust, homeOf(pizza), SNAPS);
}

/** One step. The harder he pulls, the faster the glue gives up, one thread after the other. */
export function step(pizza: Pizza, visitor: Walker, isHeld: boolean): Pizza {
  const isFree = isRepaired(pizza);
  const now = {
    ...pizza,
    isHeld: isFree ? pizza.isHeld : isHeld,
    him: visitor,
    steps: pizza.steps + 1,
  };
  const grip = isHeld ? gripOf(now) : null;
  const stretch = grip ? stretchOf(grip, visitor) : 0;
  const worn = Math.min(1, pizza.worn + stretch ** 2 * WEARS);
  const isTorn = threadsLeft({ ...now, worn }) < threadsLeft(pizza);
  const [right, near] = [visitor.x - CRUST.x, visitor.z - CRUST.z];
  const drags = (stretch * DRAGS) / (Math.hypot(right, near) || 1);
  const hasFallen = isFree && pizza.stepsTorn > FALL_STEPS;
  return {
    ...now,
    worn,
    stepsTorn: isTorn ? 0 : pizza.stepsTorn + 1,
    crust: moveCrust(now, grip && handsOf(visitor, stretch)),
    table: swing(pizza.table, { x: right * drags, y: 0, z: near * drags }, ROCKS),
    bottle: hasFallen ? roll(pizza.bottle, visitor) : pizza.bottle,
  };
}

/** All threads tear at once. If he does not hold the slice, it stays on the table. */
export const finish = (pizza: Pizza): Pizza =>
  isRepaired(pizza) ? pizza : { ...pizza, worn: 1, stepsTorn: 0 };
