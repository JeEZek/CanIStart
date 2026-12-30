import type { Climb } from './climb.ts';
import type { Wish } from './input.ts';
import { type Floor, findFloor, isAgainst, lookAround, pushOut } from './solid.ts';
import { STEP_SECONDS } from './steps.ts';

/** Something round that stands in the way. */
export interface Circle {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  /** The height of its upper end. Without it nobody gets over it. */
  readonly top?: number;
  /** One can stand up there. From everything else he slips off. */
  readonly isFlat?: boolean;
}

export interface Land {
  /** The height of the ground. The water lies at height 0. */
  heightAt(x: number, z: number): number;
  readonly obstacles: readonly Circle[];
  /** Where the ground is too steep to stand on it: the way down, 1 long. */
  slopeAt?(x: number, z: number): { readonly x: number; readonly z: number } | null;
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
  /** While he pulls himself up over an edge. */
  readonly climb?: Climb;
  /** He sits on something steep and goes down with it. */
  readonly slides?: boolean;
}

/** Somebody who stands still in the middle of the world. */
export const STILL: Walker = { x: 0, y: 0, z: 0, turn: 0, speedX: 0, speedZ: 0, rise: 0, way: 0 };

/** He is one meter high, so this is quick but not hasty. */
export const RUN_SPEED = 5.4;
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
/** On the ground nothing lifts or lowers him by more than this in one step. */
const MOST = JUMP_SPEED * STEP_SECONDS;
/** In one step he touches nothing that is farther away from him. */
const NEAR = 1;
/** So fast he slips off something. While he does, he is still falling. */
const SLIPS = { away: 3, rise: -0.5 };
/** Something steep draws him down so fast. Whoever runs up there only gets on slowly. */
const SLIDES = 3.2;

export const standAt = (x: number, z: number, land: Land): Walker => ({
  ...STILL,
  x,
  y: land.heightAt(x, z),
  z,
  turn: Math.PI,
});

/** So high his feet still get by themselves. */
export const highestOf = ({ y, rise }: Walker): number =>
  y + Math.max(0, rise) ** 2 / (2 * GRAVITY);

/** Can he go there if he gets so high? */
const isFree = (land: Land, x: number, z: number, reach: number): boolean =>
  land.heightAt(x, z) < reach;

export function turnTowards(from: number, to: number): number {
  const way = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + way * TURNING;
}

/** On in the direction in which he moves. If something has stopped him, away from its middle. */
function slipOff({ x, z, speedX, speedZ }: Walker, from: Circle): readonly [number, number] {
  const isStopped = Math.hypot(speedX, speedZ) < SLIPS.away / 2;
  const [wayX, wayZ] = isStopped ? [x - from.x, z - from.z] : [speedX, speedZ];
  const long = Math.hypot(wayX, wayZ) || 1;
  return [(wayX / long) * SLIPS.away, (wayZ / long) * SLIPS.away];
}

/** How high he is after this step, and how fast he goes up or falls. */
function fall({ y: from, rise: before }: Walker, floor: Floor, jumps: boolean, isAtEdge: boolean) {
  const stands = !floor.slippery && before <= 0 && from - floor.y < STAIR;
  let rise = before - GRAVITY * STEP_SECONDS;
  if (stands) rise = jumps ? JUMP_SPEED : 0;
  if (isAtEdge) rise = Math.max(rise, GETS_UP);
  const y = stands && rise === 0 ? from - MOST : from + rise * STEP_SECONDS;
  if (y > floor.y) return { y, rise };
  return { y: Math.min(floor.y, from + MOST), rise: floor.slippery ? SLIPS.rise : 0 };
}

/** One step of a person who runs, jumps and slides along things. */
export function walk(walker: Walker, wish: Wish, world: Land): Walker {
  const land = lookAround(world, walker, NEAR);
  const { obstacles } = land;
  const isAsked = wish.right !== 0 || wish.ahead !== 0;
  const ground = land.heightAt(walker.x, walker.z);
  const { y: under, slippery } = findFloor(land, walker, walker.y);
  const isOnGround = walker.rise === 0 && under === ground;
  const slope = (isOnGround && land.slopeAt?.(walker.x, walker.z)) || { x: 0, z: 0 };
  const slides = !isAsked && (slope.x !== 0 || slope.z !== 0);
  const wishX = wish.right * RUN_SPEED + slope.x * SLIDES;
  const wishZ = -wish.ahead * RUN_SPEED + slope.z * SLIDES;
  let speedX = walker.speedX + (wishX - walker.speedX) * GRIP;
  let speedZ = walker.speedZ + (wishZ - walker.speedZ) * GRIP;
  const slips = slippery !== undefined && under === walker.y;
  if (slips) [speedX, speedZ] = slipOff(walker, slippery);

  let x = walker.x + speedX * STEP_SECONDS;
  let z = walker.z + speedZ * STEP_SECONDS;
  // In the air his feet have to be above an edge before he gets over it. He is never put there.
  const reach = Math.max(walker.y, ground + CLIMBS);
  const nearly = walker.y + CLIMBS;
  const isAtEdge =
    isAsked &&
    ((!isFree(land, x, z, reach) && isFree(land, x, z, nearly)) ||
      (walker.rise !== 0 && isAgainst(walker, { x, z }, walker.y, nearly, obstacles)));
  if (!isFree(land, x, walker.z, reach)) x = walker.x;
  if (!isFree(land, x, z, reach)) z = walker.z;
  ({ x, z } = pushOut({ x, z }, walker.y, obstacles));
  // Something beside a wall must not push him into it, he would stand on its top.
  if (!isFree(land, x, z, reach)) ({ x, z } = walker);
  // The rest of his speed would wait at the wall and carry him over it with the next jump.
  if (slips || (!isAsked && x === walker.x)) speedX = (x - walker.x) / STEP_SECONDS;
  if (slips || (!isAsked && z === walker.z)) speedZ = (z - walker.z) / STEP_SECONDS;

  const { y, rise } = fall(walker, findFloor(land, { x, z }, walker.y), wish.jump, isAtEdge);
  const looks = isAsked ? Math.atan2(wish.right, -wish.ahead) : Math.atan2(slope.x, slope.z);
  const turn = isAsked || slides ? turnTowards(walker.turn, looks) : walker.turn;
  const way = walker.way + Math.hypot(x - walker.x, z - walker.z);
  const next = { x, y, z, turn, speedX, speedZ, rise, way };
  return slides ? { ...next, slides } : next;
}
