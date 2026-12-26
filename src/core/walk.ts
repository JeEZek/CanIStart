import type { Wish } from './input.ts';
import { STEP_SECONDS } from './steps.ts';

/** Something round that stands in the way. */
export interface Circle {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
}

export interface Land {
  /** The height of the ground. The water lies at height 0. */
  heightAt(x: number, z: number): number;
  readonly obstacles: readonly Circle[];
}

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

/** He is one meter high, so this is quick but not hasty. */
export const RUN_SPEED = 3.8;
const BODY = 0.3;
const GRIP = 0.16;
const TURNING = 0.2;
const GRAVITY = 18;
export const JUMP_SPEED = 5.8;
/** Up to this height he steps down without falling. */
const STAIR = 0.3;
/** So much higher he can still set his foot, also at the end of a jump. */
const CLIMBS = 0.45;

export const standAt = (x: number, z: number, land: Land): Walker => ({
  ...STILL,
  x,
  y: land.heightAt(x, z),
  z,
  turn: Math.PI,
});

/** Can he go there from this height? */
const isFree = (land: Land, x: number, z: number, y: number): boolean =>
  land.heightAt(x, z) - y < CLIMBS;

function pushOut(x: number, z: number, obstacles: readonly Circle[]): readonly [number, number] {
  for (const circle of obstacles) {
    const away = Math.hypot(x - circle.x, z - circle.z);
    const min = circle.radius + BODY;
    if (away >= min || away === 0) continue;
    x = circle.x + ((x - circle.x) / away) * min;
    z = circle.z + ((z - circle.z) / away) * min;
  }
  return [x, z];
}

function turnTowards(from: number, to: number): number {
  const way = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + way * TURNING;
}

/** One step of a person who runs, jumps and slides along things. */
export function walk(walker: Walker, wish: Wish, land: Land): Walker {
  const wishX = wish.right * RUN_SPEED;
  const wishZ = -wish.ahead * RUN_SPEED;
  const speedX = walker.speedX + (wishX - walker.speedX) * GRIP;
  const speedZ = walker.speedZ + (wishZ - walker.speedZ) * GRIP;

  let x = walker.x + speedX * STEP_SECONDS;
  if (!isFree(land, x, walker.z, walker.y)) x = walker.x;
  let z = walker.z + speedZ * STEP_SECONDS;
  if (!isFree(land, x, z, walker.y)) z = walker.z;
  [x, z] = pushOut(x, z, land.obstacles);
  // Something beside a wall must not push him into it, he would stand on its top.
  if (!isFree(land, x, z, walker.y)) ({ x, z } = walker);

  const ground = land.heightAt(x, z);
  const stands = walker.rise <= 0 && walker.y - ground < STAIR;
  let rise = 0;
  let y = ground;
  if (stands && wish.jump) rise = JUMP_SPEED;
  else if (!stands) rise = walker.rise - GRAVITY * STEP_SECONDS;
  if (rise !== 0) {
    y = Math.max(ground, walker.y + rise * STEP_SECONDS);
    if (y === ground) rise = 0;
  }

  const isAsked = wish.right !== 0 || wish.ahead !== 0;
  const turn = isAsked ? turnTowards(walker.turn, Math.atan2(wishX, wishZ)) : walker.turn;
  const way = walker.way + Math.hypot(x - walker.x, z - walker.z);
  return { x, y, z, turn, speedX, speedZ, rise, way };
}
