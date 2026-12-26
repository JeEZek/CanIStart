import { smooth } from '../core/curves.ts';

/**
 * The plan of the world. X goes to the right, Z towards the camera, the water lies at height 0.
 * The camera always looks to the back, so the visitor starts at the front and everything lies ahead of him.
 *
 * The land is a square piece on an endless white floor. Its front is cut off.
 */
export interface Point {
  readonly x: number;
  readonly z: number;
}

export interface Spot extends Point {
  readonly turn: number;
}

export const START: Point = { x: 0, z: 40 };
export const HILL: Point = { x: 31, z: -28 };
/** The lake is long. This is the middle of its near end, and the bay is its far end. */
export const LAKE: Point = { x: 14, z: -5 };
export const BAY: Point = { x: 23, z: -10 };
/** Here the shore of the lake begins. The water reaches about 2.5 less far. */
export const LAKE_REACH = 10;

export const HOUSES: readonly Spot[] = [
  { x: 14, z: 36, turn: -0.5 },
  { x: -17, z: 37, turn: 0.6 },
  { x: -28, z: 12, turn: 0.9 },
  { x: 29, z: 12, turn: -0.7 },
  { x: -36, z: 0, turn: 1.1 },
  { x: -21, z: -35, turn: 0.4 },
  { x: 21, z: -40, turn: -0.4 },
];

/** The land reaches so far to every side. */
export const HALF = 48;
/** The height of the white floor. A jump is just high enough to come back up on the land. */
export const FLOOR = -0.34;

export const isInside = (x: number, z: number): boolean =>
  Math.abs(x) <= HALF && Math.abs(z) <= HALF;

const fromEdge = (x: number, z: number) => HALF - Math.max(Math.abs(x), Math.abs(z));

/** How far a point is from the middle line of the lake. */
function fromLake(x: number, z: number): number {
  const longX = BAY.x - LAKE.x;
  const longZ = BAY.z - LAKE.z;
  const part = ((x - LAKE.x) * longX + (z - LAKE.z) * longZ) / (longX ** 2 + longZ ** 2);
  const at = Math.min(1, Math.max(0, part));
  return Math.hypot(x - LAKE.x - longX * at, z - LAKE.z - longZ * at);
}

/** The height of the land without its waves, its hill and its lake. */
export const PLAIN = 0.7;
/** At its edge the land is flat, so that the cut is straight. */
const FLAT = 6;

/** The height of the land that one sees. */
export function groundAt(x: number, z: number): number {
  const waves = 0.35 * Math.sin(x * 0.17) * Math.cos(z * 0.14);
  const plain = PLAIN + waves * smooth(fromEdge(x, z) / FLAT);
  const hill = 6 * Math.exp(-((x - HILL.x) ** 2 + (z - HILL.z) ** 2) / 80);
  const lake = smooth((LAKE_REACH - fromLake(x, z)) / 4);
  const bottom = Math.min(plain, -0.26);
  return plain + hill + (bottom - plain) * lake;
}

/** How high one stands here. */
export const heightAt = (x: number, z: number): number => (isInside(x, z) ? groundAt(x, z) : FLOOR);

/** Trees keep so far away from the edge. */
const EDGE = 1.6;
export const isMeadow = (x: number, z: number): boolean => fromEdge(x, z) > EDGE;
