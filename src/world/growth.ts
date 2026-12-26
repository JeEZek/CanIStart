import { smooth } from '../core/curves.ts';
/** The land grows like a wave that starts at the robot. This far behind the front it has its full height. */
export const FRONT = 5;

/** How much of its height the land has at this distance, from 0 to 1. The land view does the same on the graphics card. */
export function landAt(grown: number, distance: number): number {
  return 1 - smooth((distance - grown + FRONT) / FRONT);
}

/** How far the wave comes after a part of the building time, from 0 to 1. It starts slowly. */
export function waveAt(part: number, farthest: number): number {
  return (farthest + FRONT) * Math.min(1, Math.max(0, part)) ** 1.6;
}
