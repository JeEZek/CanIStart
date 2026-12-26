import { smooth } from '../core/curves.ts';
import { pop } from '../shared/pop.ts';
import { ROBOT } from './map.ts';

/** The land grows like a wave that starts at the robot. This far behind the front a thing has its full size. */
export const FRONT = 5;

/** How far something is from the robot, where the wave begins. */
export const fromRobot = (x: number, z: number): number => Math.hypot(x - ROBOT.x, z - ROBOT.z);

/** How much of its height the land has at this distance, from 0 to 1. The land view does the same on the graphics card. */
export function landAt(grown: number, distance: number): number {
  return 1 - smooth((distance - grown + FRONT) / FRONT);
}

/** How large something is, from 0 to 1, when the wave has come to `grown` and the thing stands at `distance`. */
export function sizeAt(grown: number, distance: number): number {
  return pop((grown - distance) / FRONT);
}

/** How far the wave comes after a part of the building time, from 0 to 1. It starts slowly. */
export function waveAt(part: number, farthest: number): number {
  return (farthest + FRONT) * Math.min(1, Math.max(0, part)) ** 1.6;
}
