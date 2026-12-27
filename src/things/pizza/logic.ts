import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { angleOf, DINNER, FRONT, GUESTS, SLICES } from './layout.ts';

/** The bottle rolls only towards the camera and back. */
export interface Bottle {
  readonly z: number;
  readonly speed: number;
}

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
  /** Steps since the last thread tore. */
  readonly stepsFree: number;
  readonly bottle: Bottle;
}

export const THREADS = 4;
/** The bottle needs so many steps to fall from the table to the ground. */
export const FALL_STEPS = 34;
/** On the ground it lies between these two places. */
export const BOTTLE_X = { from: 1.9, to: 3.5 };

/** So near to the table or to a guest he touches the glue. */
const REACH = 0.7;
/** Nearer to the middle the threads hang loose. */
const SLACK = 2.45;
/** The part of the glue that gives up in one step, for every unit the threads are stretched. */
const WEAR = 0.36 * STEP_SECONDS;
const FADES = 0.93;
const ROLL = { near: 1.9, far: 4.3, start: 0.07, slows: 0.97, kick: 0.09, reach: 0.65, high: 0.6 };

export const start: Pizza = {
  mine: FRONT,
  isHeld: false,
  worn: 0,
  jolt: 0,
  at: { x: 0, y: 0, z: 9 },
  stepsFree: 0,
  bottle: { z: ROLL.near, speed: ROLL.start },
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
  DINNER.some((circle) => Math.hypot(x - circle.x, z - circle.z) < circle.radius + REACH);

/** The slice next to him. Those of the guests are taken. */
function nearestSlice(x: number, z: number): number {
  const angle = Math.atan2(x, z);
  let best = FRONT;
  let near = Number.NEGATIVE_INFINITY;
  for (let slice = 0; slice < SLICES; slice++) {
    const likeness = Math.cos(angleOf(slice) - angle);
    if (GUESTS.includes(slice) || likeness <= near) continue;
    best = slice;
    near = likeness;
  }
  return best;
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

/** One step: the slice he touches sticks to him, and the farther he runs the faster the glue gives up. */
export function step(pizza: Pizza, visitor: Walker): Pizza {
  const { x, y, z } = visitor;
  const moved = { ...pizza, at: { x, y, z }, jolt: pizza.jolt * FADES };
  if (isRepaired(pizza)) {
    const stepsFree = pizza.stepsFree + 1;
    const bottle = stepsFree > FALL_STEPS ? roll(pizza.bottle, visitor) : pizza.bottle;
    return { ...moved, stepsFree, bottle };
  }
  if (!pizza.isHeld) {
    if (!touches(visitor)) return moved;
    return { ...moved, isHeld: true, mine: nearestSlice(x, z), jolt: 1 };
  }
  const next = { ...moved, worn: Math.min(1, pizza.worn + stretch(moved) * WEAR) };
  return threadsLeft(next) < threadsLeft(pizza) ? { ...next, jolt: 1 } : next;
}

/** All threads tear at once. If no slice sticks to him, all of them stay on the table. */
export const finish = (pizza: Pizza): Pizza =>
  isRepaired(pizza) ? pizza : { ...pizza, worn: 1, jolt: 1 };
