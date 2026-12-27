/** Half of a side of the square house. It stands with a corner to the camera. */
export const HALF = 1.35;
/** The end of a rail, seen from the middle of the upper end of the stairs. Here he takes it. */
export const RAIL = { aside: 0.615, out: 2.08, high: 0.95 };
/** So much way it takes to swing around one corner. */
const CORNER = 2;
const SIDE = HALF * 2 + CORNER;
const QUARTER = Math.PI / 2;
/** Where the blank wall looks, in radians. The door is in the next wall. */
const BLANK_WALL = -Math.PI / 4;
export const DOOR_WALL = BLANK_WALL + QUARTER;
/** Once around the house. */
export const ROUND = SIDE * 4;
/** The way from the middle of the blank wall to the door. */
export const DOOR = SIDE;

export interface Point {
  readonly x: number;
  readonly z: number;
}

/** The middle of the house. In front of it, where people run, is the middle of the whole thing. */
export const HOUSE: Point = { x: 0, z: -1.8 };

/** A place at the house: `x`, `z` on the wall and the direction that leads away from it. */
export interface Spot extends Point {
  readonly turn: number;
  readonly isCorner: boolean;
}

/** `aside` along a wall and `out` away from it, seen from the point `from`. */
export function pointFrom(from: Point, turn: number, aside: number, out: number): Point {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  return { x: from.x + aside * cos + out * sin, z: from.z - aside * sin + out * cos };
}

/** The other way round: how far aside and how far out a point is, seen from a spot. */
export function seenFrom({ x, z, turn }: Spot, point: Point) {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const right = point.x - x;
  const near = point.z - z;
  return { aside: right * cos - near * sin, out: right * sin + near * cos };
}

/** Where the top of the stairs is after `way` metres along the walls. At a corner it only turns. */
export function spotAt(way: number): Spot {
  const all = (((way + HALF) % ROUND) + ROUND) % ROUND;
  const side = Math.floor(all / SIDE);
  const rest = all - side * SIDE;
  const wall = BLANK_WALL + side * QUARTER;
  const bend = Math.max(0, rest - HALF * 2) / CORNER;
  const at = pointFrom(HOUSE, wall, Math.min(rest, HALF * 2) - HALF, HALF);
  return { ...at, turn: wall + bend * QUARTER, isCorner: bend > 0 };
}

/** How far a point `out` from the wall moves when the stairs go one metre. */
export const reachAt = (spot: Spot, out: number): number =>
  spot.isCorner ? (QUARTER / CORNER) * out : 1;

/** The shortest way to the door. Plus and minus are the two directions around the house. */
export function wayToDoor(way: number): number {
  const all = (((DOOR - way) % ROUND) + ROUND) % ROUND;
  return all > ROUND / 2 ? all - ROUND : all;
}
