import type { Wish } from './input.ts';
import { STEP_SECONDS } from './steps.ts';

export interface Walker {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Where he looks, in radians. 0 is towards the camera. */
  readonly turn: number;
  readonly speedX: number;
  readonly speedZ: number;
  /** How fast he goes up or falls. */
  readonly rise: number;
  /** How far he has run. His legs follow it. */
  readonly way: number;
}

/** Somebody who stands still in the middle of the world. */
export const STILL: Walker = { x: 0, y: 0, z: 0, turn: 0, speedX: 0, speedZ: 0, rise: 0, way: 0 };

export const RUN_SPEED = 5;
const GRIP = 0.16;
const TURNING = 0.2;
const GRAVITY = 18;
const JUMP_SPEED = 5.8;

function turnTowards(from: number, to: number): number {
  const way = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + way * TURNING;
}

/** One step of a person who runs and jumps. The ground lies at height 0. */
export function walk(walker: Walker, wish: Wish): Walker {
  const wishX = wish.right * RUN_SPEED;
  const wishZ = -wish.ahead * RUN_SPEED;
  const speedX = walker.speedX + (wishX - walker.speedX) * GRIP;
  const speedZ = walker.speedZ + (wishZ - walker.speedZ) * GRIP;

  const x = walker.x + speedX * STEP_SECONDS;
  const z = walker.z + speedZ * STEP_SECONDS;

  const stands = walker.rise <= 0 && walker.y === 0;
  let rise = 0;
  if (stands && wish.jump) rise = JUMP_SPEED;
  else if (!stands) rise = walker.rise - GRAVITY * STEP_SECONDS;
  const y = Math.max(0, walker.y + rise * STEP_SECONDS);
  if (y === 0) rise = 0;

  const isAsked = wish.right !== 0 || wish.ahead !== 0;
  const turn = isAsked ? turnTowards(walker.turn, Math.atan2(wishX, wishZ)) : walker.turn;
  const way = walker.way + Math.hypot(x - walker.x, z - walker.z);
  return { x, y, z, turn, speedX, speedZ, rise, way };
}
