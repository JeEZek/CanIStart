import { smooth } from '../../core/curves.ts';
import { LONG } from './touch.ts';

/** The man who could not leave the house. The times are seconds since the repair. */
export const DIVE = { from: 0.05, to: 0.6 };
export const OPENS = { from: 0.45, to: 0.75 };
const WALK = { from: 0.75, to: 2.1 };
/** Behind the door, and in front of the lowest step. */
const INSIDE = -0.4;
const DOWN = LONG + 0.5;

export const PLATFORM = 0.6;
export const TOP = 1.5;
export const STEPS = 4;
const STEP = { long: (LONG - PLATFORM) / STEPS, high: 0.29 };

/** The height of the step `out` metres away from the wall. */
export function treadAt(out: number): number {
  if (out < PLATFORM) return TOP;
  if (out >= LONG) return 0;
  return TOP - (Math.floor((out - PLATFORM) / STEP.long) + 1) * STEP.high;
}

/** How far away from the wall he is while he walks down. */
export const walkedOut = (since: number): number =>
  INSIDE + (DOWN - INSIDE) * Math.min(1, Math.max(0, (since - WALK.from) / (WALK.to - WALK.from)));

export const isInside = (since: number): boolean => since >= DIVE.to && since < WALK.from;

/** How far the door is open, from 0 to 1. */
export const doorAt = (since: number): number =>
  smooth((since - OPENS.from) / (OPENS.to - OPENS.from));
