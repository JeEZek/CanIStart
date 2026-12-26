import type { Circle } from '../../core/walk.ts';
import { TOP } from './friend.ts';
import { LONG, WIDE } from './touch.ts';
import { DOOR, DOOR_WALL, HALF, HOUSE, type Point, pointFrom, seenFrom, spotAt } from './track.ts';

export const ROOF = 2.75;
const NOTHING = Number.NEGATIVE_INFINITY;
/** The middle of the wall with the door. Everything here is measured from it. */
const AT_DOOR = spotAt(DOOR);
/** He stops before his face is in the wall. */
const WALL = 0.15;
/** Who runs through the flowers sinks in a little. */
const FLOWERS = { aside: 0.4, from: 0.12, to: 1.78, high: 0.15 };

/** The posts on the edge of the roof. Below them he slides along the wall. */
const POST = { radius: 0.05, every: 0.2, gate: 0.85 };
const POSTS = Array.from({ length: 14 }, (_, i) => (i - 6.5) * POST.every);
export const FENCE: readonly Circle[] = [
  // Along the blank wall, seen from the middle of the house.
  ...POSTS.map((aside) => pointFrom(HOUSE, DOOR_WALL - Math.PI / 2, aside, HALF - POST.radius)),
  // Beside the door, with a gate for him in the middle.
  ...POSTS.filter((aside) => Math.abs(aside) > POST.gate).map((aside) =>
    pointFrom(HOUSE, DOOR_WALL, aside, HALF - POST.radius),
  ),
].map((at) => ({ ...at, radius: POST.radius }));

/** The stairs are as solid as the house, nobody runs through them. */
const stairsAt = (aside: number, out: number): number =>
  Math.abs(aside) < WIDE / 2 && out > 0 && out < LONG ? TOP : NOTHING;

/** How high one stands here: on the roof, among the flowers and, once they are at the door, on the stairs. */
export function floorAt(isRepaired: boolean, point: Point): number {
  const { aside, out } = seenFrom(AT_DOOR, point);
  if (Math.abs(aside) < HALF + WALL && out < WALL && out > -HALF * 2 - WALL) return ROOF;
  if (isRepaired) return stairsAt(aside, out);
  const isBed = Math.abs(aside) < FLOWERS.aside && out > FLOWERS.from && out < FLOWERS.to;
  return isBed ? FLOWERS.high : NOTHING;
}
