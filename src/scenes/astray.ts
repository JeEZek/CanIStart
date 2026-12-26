import { arc } from '../core/curves.ts';
import { type Land, standAt, type Walker } from '../core/walk.ts';
import { HALF, isInside, START } from '../world/map.ts';

/** So far he may run on the white floor until the robot comes after him. */
const FAR = 8;
/** The robot throws him so high. From a corner he flies in a bow, because the wall stands in the way. */
const HIGH = 4;
const BOW = 6;
/** The robot needs this part of the time to take a swing. */
const SWING = 0.15;

/** How much of his way lies on the white floor since he has left the world. */
export const wayOutside = (way: number, before: Walker, now: Walker): number =>
  isInside(now.x, now.z) ? 0 : way + now.way - before.way;

/** He has run too far, or he wants to go around the corner. What is behind the world is a surprise for the end. */
export const isAstray = (way: number, { z }: Walker): boolean => way > FAR || (way > 0 && z < HALF);

/** Where the visitor is when the robot has thrown him back to the trail. `part` of the throw is over, from 0 to 1. */
export function flyHome(from: Walker, part: number, land: Land): Walker {
  const home = { ...standAt(START.x, START.z, land), way: from.way };
  if (part === 1) return home;
  const flown = Math.max(0, (part - SWING) / (1 - SWING));
  const between = (a: number, b: number) => a + (b - a) * flown;
  const bow = Math.abs(from.x) > HALF ? BOW : 0;
  return {
    ...home,
    x: between(from.x, home.x),
    y: between(from.y, home.y) + HIGH * arc(flown),
    z: between(from.z, home.z) + bow * arc(flown),
    // It says that he is in the air.
    rise: flown > 0 ? 1 : 0,
  };
}
