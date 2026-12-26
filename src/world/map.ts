import { smooth } from '../core/curves.ts';

/**
 * The plan of the world. X goes to the right, Z towards the camera.
 * The camera always looks to the back, so the visitor starts at the front and everything lies ahead of him.
 *
 * The land is a square piece on an endless white floor.
 */
export interface Point {
  readonly x: number;
  readonly z: number;
}

export const START: Point = { x: 0, z: 40 };
export const HILL: Point = { x: 31, z: -28 };

/** The land reaches so far to every side. */
export const HALF = 48;
/** The height of the white floor. A jump is just high enough to come back up on the land. */
export const FLOOR = -0.34;

export const isInside = (x: number, z: number): boolean =>
  Math.abs(x) <= HALF && Math.abs(z) <= HALF;

const fromEdge = (x: number, z: number) => HALF - Math.max(Math.abs(x), Math.abs(z));

/** The height of the land without its waves and its hill. */
const PLAIN = 0.7;
/** At its edge the land is flat. */
const FLAT = 6;

/** The height of the land that one sees. */
export function groundAt(x: number, z: number): number {
  const waves = 0.35 * Math.sin(x * 0.17) * Math.cos(z * 0.14);
  const plain = PLAIN + waves * smooth(fromEdge(x, z) / FLAT);
  const hill = 6 * Math.exp(-((x - HILL.x) ** 2 + (z - HILL.z) ** 2) / 80);
  return plain + hill;
}

/** How high one stands here. */
export const heightAt = (x: number, z: number): number => (isInside(x, z) ? groundAt(x, z) : FLOOR);
