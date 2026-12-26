import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { FRONT, SLICES, TABLE } from './layout.ts';

export interface Pizza {
  /** The slice that sticks to the visitor, or the one that waits for him. */
  readonly mine: number;
  readonly isHeld: boolean;
  /** How much the glue has given up, from 0 to 1. It never gets better again. */
  readonly worn: number;
  /** 1 when something tears or sticks, then it fades. Everything shakes with it. */
  readonly jolt: number;
  /** Where the visitor is. */
  readonly at: { readonly x: number; readonly y: number; readonly z: number };
}

export const THREADS = 4;

/** So near to the table he touches the glue. */
const REACH = 0.7;
/** Nearer to the middle the threads hang loose. */
const SLACK = 2.45;
/** The part of the glue that gives up in one step, for every unit the threads are stretched. */
const WEAR = 0.36 * STEP_SECONDS;
const FADES = 0.93;

export const start: Pizza = {
  mine: FRONT,
  isHeld: false,
  worn: 0,
  jolt: 0,
  at: { x: 0, y: 0, z: 9 },
};

export const isRepaired = (pizza: Pizza): boolean => pizza.worn >= 1;

/** The threads between his slice and the table that still hold. */
export const threadsLeft = ({ worn }: Pizza): number => Math.ceil((1 - worn) * THREADS);

/** How far he has stretched the threads. A jump pulls too. */
export function stretch({ isHeld, at }: Pizza): number {
  if (!isHeld) return 0;
  return Math.hypot(Math.max(0, Math.hypot(at.x, at.z) - SLACK), at.y);
}

const touches = ({ x, z }: Walker): boolean =>
  Math.hypot(x - TABLE.x, z - TABLE.z) < TABLE.radius + REACH;

/** The slice next to him. */
function nearestSlice(x: number, z: number): number {
  const slice = Math.round((Math.atan2(x, z) / (Math.PI * 2)) * SLICES);
  return (slice + SLICES) % SLICES;
}

/** One step: the slice he touches sticks to him, and the farther he runs the faster the glue gives up. */
export function step(pizza: Pizza, visitor: Walker): Pizza {
  const { x, y, z } = visitor;
  const moved = { ...pizza, at: { x, y, z }, jolt: pizza.jolt * FADES };
  if (isRepaired(pizza)) return moved;
  if (!pizza.isHeld) {
    if (!touches(visitor)) return moved;
    return { ...moved, isHeld: true, mine: nearestSlice(x, z), jolt: 1 };
  }
  const next = { ...moved, worn: Math.min(1, pizza.worn + stretch(moved) * WEAR) };
  return threadsLeft(next) < threadsLeft(pizza) ? { ...next, jolt: 1 } : next;
}
