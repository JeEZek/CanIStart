import { type Grip, handsOf, type Point, stretchOf } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { STILL, type Walker } from '../../core/walk.ts';
import { CRUST, DINNER, OUT } from './layout.ts';
import { follow, push, REST, type Spring, swing } from './spring.ts';

export interface Pizza {
  /** Where hands hold the orange crust: at the table, away from it, or on its way back. */
  readonly crust: Spring;
  /** How far the table has come after him. */
  readonly table: Spring;
  /** How far the bottle on it leans, for every meter of its height. */
  readonly bottle: Spring;
  /** He holds the slice. If he held it when the last thread tore, he has it. */
  readonly isHeld: boolean;
  /** How much of the glue has given up, from 0 to 1. It never gets better again. */
  readonly worn: number;
  readonly him: Walker;
  readonly steps: number;
  /** Steps since the last thread tore. */
  readonly stepsTorn: number;
}

export const THREADS = 4;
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
/** The bottle is heavy: when the table jerks, it stays behind. It goes aside more than it leans, so one sees it from the front. */
const WOBBLES = { pull: 62, brake: 2.6, lags: 0.25, aside: 1.4 };
/** So far the table comes after him at most. */
export const DRAGS = 0.55;
/** Whoever runs into the table faster than this, so near to it, pushes it a little, and the bottle much more. */
const BUMPS = { near: 0.4, speed: 1.5, table: 0.1, bottle: 0.17, calm: 0.02 };

export const start: Pizza = {
  crust: { at: CRUST, speed: REST.speed },
  table: REST,
  bottle: REST,
  isHeld: false,
  worn: 0,
  him: { ...STILL, z: 9 },
  steps: 0,
  stepsTorn: 1000,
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

/** The place of the crust when nobody holds it. Without the glue the slice slips back into the pizza. */
function homeOf(pizza: Pizza): Point {
  if (isRepaired(pizza)) return { ...CRUST, z: CRUST.z - OUT };
  const { high, far, haste } = BECKONS;
  return { ...CRUST, y: CRUST.y + high + Math.sin(pizza.steps * haste) * far };
}

/** Does he run into the table or into one of the guests? As long as the bottle wobbles, nobody notices the next bump. */
function isBump({ at, speed }: Spring, { x, z, speedX, speedZ }: Walker): boolean {
  if (Math.hypot(at.x, at.z, speed.x, speed.z) > BUMPS.calm) return false;
  const inwards = -(x * speedX + z * speedZ) / Math.hypot(x, z);
  const isThere = DINNER.some((c) => Math.hypot(x - c.x, z - c.z) < c.radius + BUMPS.near);
  return isThere && inwards > BUMPS.speed;
}

/** The table comes after him, and the bottle on it wobbles with every jerk and every bump. */
function rock({ table, bottle }: Pizza, visitor: Walker, stretch: number) {
  const { x, z, speedX, speedZ } = visitor;
  const drags = (stretch * DRAGS) / (farFromCrust(visitor) || 1);
  const bump = isBump(bottle, visitor) ? 1 : 0;
  const pushed = push(table, speedX * BUMPS.table * bump, speedZ * BUMPS.table * bump);
  const pulled = { x: (x - CRUST.x) * drags, y: 0, z: (z - CRUST.z) * drags };
  const moved = swing(pushed, pulled, ROCKS);
  const right = speedX * BUMPS.bottle * bump - (moved.speed.x - pushed.speed.x) * WOBBLES.lags;
  const near = speedZ * BUMPS.bottle * bump - (moved.speed.z - pushed.speed.z) * WOBBLES.lags;
  const { aside } = WOBBLES;
  const wobbling = push(bottle, right + near * aside, near - right * aside);
  return { table: moved, bottle: swing(wobbling, REST.at, WOBBLES) };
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
  return {
    ...now,
    ...rock(pizza, visitor, stretch),
    worn,
    stepsTorn: isTorn ? 0 : pizza.stepsTorn + 1,
    crust: moveCrust(now, grip && handsOf(visitor, stretch)),
  };
}

/** All threads tear at once. If he does not hold the slice, it stays on the table. */
export const finish = (pizza: Pizza): Pizza =>
  isRepaired(pizza) ? pizza : { ...pizza, worn: 1, stepsTorn: 0 };
