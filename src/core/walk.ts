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
export const RUN_SPEED = 5.4;
const BODY = 0.3;
const GRIP = 0.12;
const TURNING = 0.2;
const GRAVITY = 18;
export const JUMP_SPEED = 5.8;
/** Up to this height he steps down without falling. */
const STAIR = 0.3;
/** So much higher than the ground below him he can still set his foot, also at the end of a jump. */
const CLIMBS = 0.45;
/** If he jumps and an edge is only so much above his feet, he gets up to it so fast. */
const GETS_UP = 2.4;

export const standAt = (x: number, z: number, land: Land): Walker => ({
  ...STILL,
  x,
  y: land.heightAt(x, z),
  z,
  turn: Math.PI,
});

/** Can he go there if he gets so high? */
const isFree = (land: Land, x: number, z: number, reach: number): boolean =>
  land.heightAt(x, z) < reach;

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
  const isAsked = wish.right !== 0 || wish.ahead !== 0;
  const wishX = wish.right * RUN_SPEED;
  const wishZ = -wish.ahead * RUN_SPEED;
  let speedX = walker.speedX + (wishX - walker.speedX) * GRIP;
  let speedZ = walker.speedZ + (wishZ - walker.speedZ) * GRIP;

  let x = walker.x + speedX * STEP_SECONDS;
  let z = walker.z + speedZ * STEP_SECONDS;
  // In the air his feet have to be above an edge before he gets over it. He is never put there.
  const reach = Math.max(walker.y, land.heightAt(walker.x, walker.z) + CLIMBS);
  const isAtEdge = isAsked && !isFree(land, x, z, reach) && isFree(land, x, z, walker.y + CLIMBS);
  if (!isFree(land, x, walker.z, reach)) x = walker.x;
  if (!isFree(land, x, z, reach)) z = walker.z;
  [x, z] = pushOut(x, z, land.obstacles);
  // Something beside a wall must not push him into it, he would stand on its top.
  if (!isFree(land, x, z, reach)) ({ x, z } = walker);
  // The rest of his speed would wait at the wall and carry him over it with the next jump.
  if (!isAsked && x === walker.x) speedX = 0;
  if (!isAsked && z === walker.z) speedZ = 0;

  const ground = land.heightAt(x, z);
  const stands = walker.rise <= 0 && walker.y - ground < STAIR;
  let rise = 0;
  let y = ground;
  if (stands && wish.jump) rise = JUMP_SPEED;
  else if (!stands) rise = walker.rise - GRAVITY * STEP_SECONDS;
  if (isAtEdge) rise = Math.max(rise, GETS_UP);
  if (rise !== 0) {
    y = Math.max(ground, walker.y + rise * STEP_SECONDS);
    if (y === ground) rise = 0;
  }

  const turn = isAsked ? turnTowards(walker.turn, Math.atan2(wishX, wishZ)) : walker.turn;
  const way = walker.way + Math.hypot(x - walker.x, z - walker.z);
  return { x, y, z, turn, speedX, speedZ, rise, way };
}
