import type { Circle, Walker } from '../../core/walk.ts';
import { PLATFORM, STEP, TOP, treadAt } from './friend.ts';
import {
  DOOR,
  DOOR_WALL,
  HALF,
  HOUSE,
  LONG,
  type Point,
  pointFrom,
  seenFrom,
  spotAt,
  WIDE,
} from './track.ts';

/** From the platform one jump is enough. */
export const ROOF = 2.75;
/** Too high for his foot, also from the slope to the next step. */
const RAIL = 0.8;
const NOTHING = Number.NEGATIVE_INFINITY;
/** The middle of the wall with the door. Everything here is measured from it. */
const AT_DOOR = spotAt(DOOR);
/** He stops before his face is in the wall. */
const WALL = 0.15;
/** Who runs through the flowers sinks in a little. */
const FLOWERS = { aside: 0.4, from: 0.12, to: 1.78, high: 0.15 };
/** From here on his feet already rise to the next step, so that he does not jerk. */
const RISES = 0.4;
/** The rails begin at the second step and lead him softly to the middle. */
const RAILS = {
  from: LONG - STEP.long,
  outside: WIDE / 2 + 0.1,
  wide: 0.68,
  narrow: 0.5,
  slope: 0.35,
};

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

function stairsAt(aside: number, out: number): number {
  const side = Math.abs(aside);
  if (out <= 0 || out >= LONG || side > RAILS.outside) return NOTHING;
  const tread = treadAt(out);
  const free = Math.min(
    RAILS.wide,
    Math.max(RAILS.narrow, RAILS.wide - (RAILS.from - out) * RAILS.slope),
  );
  if (out < RAILS.from && side > free) return tread + RAIL;
  if (out < PLATFORM) return TOP;
  const part = ((out - PLATFORM) / STEP.long) % 1;
  return tread + STEP.high * Math.max(0, 1 - part / RISES);
}

/**
 * How high one stands here: on the roof, among the flowers and on the stairs, `way` metres along the walls.
 * In the air nobody stands on them, then it is null.
 */
export function floorAt(way: number | null, point: Point): number {
  const { aside, out } = seenFrom(AT_DOOR, point);
  if (Math.abs(aside) < HALF + WALL && out < WALL && out > -HALF * 2 - WALL) return ROOF;
  const stairs = way === null ? null : seenFrom(spotAt(way), point);
  const step = stairs ? stairsAt(stairs.aside, stairs.out) : NOTHING;
  const isBed = Math.abs(aside) < FLOWERS.aside && out > FLOWERS.from && out < FLOWERS.to;
  return isBed ? Math.max(FLOWERS.high, step) : step;
}

/** The visitor has made it to the roof. */
export const isOnRoof = (visitor: Walker): boolean =>
  visitor.y > ROOF - 0.1 && floorAt(null, visitor) === ROOF;
