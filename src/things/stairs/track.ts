import { smooth } from '../../core/curves.ts';

/** Half of a side of the square house. It stands with a corner to the camera. */
export const HALF = 1.35;
/** How far the stairs reach from the wall, and how wide they are. */
export const LONG = 2.1;
export const WIDE = 1.3;
/** The end of a rail, seen from the middle of the upper end of the stairs. Here he pushes. */
export const RAIL = { aside: 0.615, out: 2.08, high: 0.95 };

const QUARTER = Math.PI / 2;
/** Where the blank wall looks, in radians. The door is in the next wall. */
const BLANK_WALL = -Math.PI / 4;
export const DOOR_WALL = BLANK_WALL + QUARTER;
/** The way around the corner is as long as the way of the rails there. So the stairs are equally heavy everywhere. */
const CORNER = QUARTER * Math.hypot(RAIL.aside, RAIL.out);
/** At the left end of the blank wall. */
export const FIRST = WIDE / 2 - HALF;
/** The way from the middle of the blank wall to the door. */
export const DOOR = HALF * 2 + CORNER;

export interface Point {
  readonly x: number;
  readonly z: number;
}

/** The middle of the house. In front of it, where people run, is the middle of the whole thing. */
export const HOUSE: Point = { x: 0, z: -1.8 };

/** A place at the house: `x`, `z` on the wall and the direction that leads away from it. */
interface Spot extends Point {
  readonly turn: number;
}

/** `aside` along a wall and `out` away from it, seen from the point `from`. */
export function pointFrom(from: Point, turn: number, aside: number, out: number): Point {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  return { x: from.x + aside * cos + out * sin, z: from.z - aside * sin + out * cos };
}

/** The other way round: how far aside and how far out a point is, seen from a spot. */
export function seenFrom({ x, z, turn }: Spot, point: Point): Beside {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const right = point.x - x;
  const near = point.z - z;
  return { aside: right * cos - near * sin, out: right * sin + near * cos };
}

/** Where the top of the stairs is after `way` metres along the walls. At the corner it only turns. */
export function spotAt(way: number): Spot {
  const bend = Math.min(1, Math.max(0, (way - HALF) / CORNER));
  const at =
    way < HALF
      ? pointFrom(HOUSE, BLANK_WALL, way, HALF)
      : pointFrom(HOUSE, DOOR_WALL, Math.max(-HALF, way - DOOR), HALF);
  return { ...at, turn: BLANK_WALL + bend * QUARTER };
}

/** The bend begins and ends softly. */
const SOFTLY = 0.7;

/** How much they are in the bend here, from 0 to 1. */
export const bendAt = (way: number): number =>
  smooth((way - HALF) / SOFTLY) * smooth((HALF + CORNER - way) / SOFTLY);

/** A place that goes along with the stairs: so far to the right of their middle, and so far away from the wall. */
export interface Beside {
  readonly aside: number;
  readonly out: number;
}

/** Where a place beside the stairs is when they have rolled so far. */
export function placeAt(way: number, { aside, out }: Beside): Point {
  const spot = spotAt(way);
  return pointFrom(spot, spot.turn, aside, out);
}

export const besideAt = (way: number, point: Point): Beside => seenFrom(spotAt(way), point);

/** The same point, or the nearest one that is so far away from another one. */
export function keepAway(point: Point, from: Point, room: number): Point {
  const x = point.x - from.x;
  const z = point.z - from.z;
  const away = Math.hypot(x, z);
  if (away >= room || away === 0) return point;
  return { x: from.x + (x / away) * room, z: from.z + (z / away) * room };
}
