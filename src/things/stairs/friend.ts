import { closer, smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { DOOR_WALL, HALF, HOUSE, keepAway, LONG, type Point, pointFrom } from './track.ts';

/** The man who could not leave the house. The times are seconds since the repair. */
export const DIVE = { from: 0.05, to: 0.6 };
const HATCH = { opens: 0.25, shuts: 0.3 };
export const OPENS = { from: 0.45, to: 0.75 };
export const DOWN_AFTER = 2.1;
const WALK = { from: 0.75, to: DOWN_AFTER };
/** Behind the door, and in front of the lowest step. */
const INSIDE = -0.4;
const DOWN = LONG + 0.5;

export const PLATFORM = 0.6;
export const TOP = 1.5;
const STEPS = 4;
/** The lowest one has to be low enough for the foot of the visitor, also where the ground leans. */
export const STEP = { long: (LONG - PLATFORM) / STEPS, high: 0.29 };

/** Behind the blanket with the tea and the cake. On it sits whoever has ridden on the stairs. */
const HOME: Point = { x: 3.35, z: 0.05 };
/** From here he and the visitor on the roof see each other. */
const LOOKS_UP: Point = { x: -3.6, z: -2.9 };
const SPEED = 2.6 * STEP_SECONDS;
const HURRIES = 1.7;
/** So much room he leaves to the visitor and to the house with its stairs. */
const ROOM = 0.8;
const AROUND_HOUSE = 3.7;
/** So far he steps aside at once. */
const ASIDE = 0.1;

/** On the ground. Before that, on the roof, in the house and on the stairs, there is none. */
export interface Friend extends Point {
  readonly turn: number;
  readonly isHome: boolean;
}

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

/** How far the hatch in the roof is open, from 0 to 1. It falls shut behind him. */
export const hatchAt = (since: number): number =>
  smooth(since / HATCH.opens) * (1 - smooth((since - DIVE.to) / HATCH.shuts));

/** How far the door is open, from 0 to 1. */
export const doorAt = (since: number): number =>
  smooth((since - OPENS.from) / (OPENS.to - OPENS.from));

function stepTo(from: Point, to: Point, most: number): Point {
  const part = Math.min(1, most / (Math.hypot(to.x - from.x, to.z - from.z) || 1));
  return { x: from.x + (to.x - from.x) * part, z: from.z + (to.z - from.z) * part };
}

/**
 * On the ground he runs to his place, turns to the visitor and hurries out of his way.
 * `isAmazed`: the visitor is on the roof, and he runs to where he can see him.
 */
export function moveFriend(
  friend: Friend | null,
  since: number,
  visitor: Walker,
  isAmazed = false,
): Friend | null {
  if (!friend) {
    if (since < WALK.to) return null;
    const foot = pointFrom(HOUSE, DOOR_WALL, 0, HALF + DOWN);
    return { ...foot, turn: DOOR_WALL, isHome: false };
  }
  const goal = isAmazed ? LOOKS_UP : HOME;
  const speed = isAmazed ? SPEED * HURRIES : SPEED;
  const toX = goal.x - friend.x;
  const toZ = goal.z - friend.z;
  const far = Math.hypot(toX, toZ);
  const isHome = far < speed * 2;
  const part = isHome ? 0 : speed / far;
  const wanted = { x: friend.x + toX * part, z: friend.z + toZ * part };
  const away = keepAway(keepAway(wanted, visitor, ROOM), HOUSE, AROUND_HOUSE);
  const free = stepTo(friend, away, ASIDE);
  const look = isHome ? Math.atan2(visitor.x - free.x, visitor.z - free.z) : Math.atan2(toX, toZ);
  const turn = Math.atan2(Math.sin(look - friend.turn), Math.cos(look - friend.turn));
  return { ...free, turn: friend.turn + closer(0, turn), isHome };
}
