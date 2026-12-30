import { smooth } from '../core/curves.ts';
import type { Circle } from '../core/walk.ts';
import { solidSign } from '../shared/sign.ts';

/**
 * The plan of the world. X goes to the right, Z towards the camera, the water lies at height 0.
 * The camera always looks to the back, so the visitor starts at the front and everything lies ahead of him.
 *
 * The land is a square piece on an endless white floor. Its front is cut off, and on the three other sides
 * there are walls with a painted sky.
 */
export interface Point {
  readonly x: number;
  readonly z: number;
}

export interface Spot extends Point {
  readonly turn: number;
}

export const START: Point = { x: 0, z: 40 };
/** Here the robot asks and builds, in the middle of the empty scene. */
export const ROBOT: Point = { x: 0, z: 0 };
/** The free middle of the village. Everybody comes through here, and from here one road leads to every thing. */
export const SQUARE: Circle = { x: 0, z: 5, radius: 10.5 };
/** The hill is low, or the lighthouse would stand above the upper edge of the picture for everybody on the square. */
export const HILL: Point = { x: 21, z: -37.4 };
/** The lake is long. The salmon swims at this end of it and the whale at the other one. */
export const LAKE: Point = { x: 26, z: -2.4 };
export const BAY: Point = { x: 35.4, z: -7.4 };
/** Here the shore of the lake begins. The water reaches about 2.5 less far. */
export const LAKE_REACH = 10;

/** A place for something that looks at somebody who stands there. */
export const facing = (x: number, z: number, to: Point = SQUARE): Spot => ({
  x,
  z,
  turn: Math.atan2(to.x - x, to.z - z),
});

/** A point beside something that is turned: `x` to its right and `z` in front of it. */
export const pointOf = ({ x, z, turn }: Spot, at: Point): Point => ({
  x: x + at.x * Math.cos(turn) + at.z * Math.sin(turn),
  z: z - at.x * Math.sin(turn) + at.z * Math.cos(turn),
});

/** The village stands around its square and along the street. The last three are farther away, each of them alone. */
export const HOUSES: readonly Spot[] = [
  facing(-22.2, 5.6),
  facing(-10.4, -9.2),
  facing(8.2, -8.8),
  facing(14.3, -2),
  facing(-7.6, -15.6, { x: -2, z: -11 }),
  facing(11.4, -13.4, { x: 5, z: -8 }),
  facing(9.4, 19.8, { x: 0, z: 20 }),
  facing(39, 24, { x: 30, z: 30 }),
  facing(34, -20.6, { x: 30, z: -8 }),
  facing(-16.6, -43.4, { x: -19, z: -36 }),
];

/** The land reaches so far to every side. */
export const HALF = 48;
/** From the robot to the farthest corner of the land. */
export const FARTHEST = Math.hypot(HALF, HALF + ROBOT.z);
/** The height of the white floor. A jump is just high enough to come back up on the land. */
export const FLOOR = -0.34;
/** The upper end of the painted walls. */
export const WALL_TOP = 22;
export const WALL_THICK = 0.5;
/** Outside there is a post for every sheet of the sky, and a prop that reaches so far from the wall. */
export const POSTS = [-48, -32, -16, 0, 16, 32, 48];
export const PROP_OUT = 4;

/** A sign of the robot, and how wide its board is. */
interface Sign extends Point {
  readonly width: number;
}

export const SIGN_EDGE: Sign = { x: 5.4, z: 45.6, width: 3.4 };
/** Here somebody still paints the sky on the left wall. */
export const LADDER: Point = { x: -46.7, z: 1 };
/** At the end the visitor stands here at the front edge, with the robot between him and the sign. */
export const LAST_PLACE: Point = { x: 0.9, z: 46.7 };
export const SIGN_SKY: Sign = { x: 4.2, z: -46.9, width: 2.3 };

/** His nose touches the sky before his middle does. */
const NOSE = 0.42;
/** So far his middle comes to a wall from inside. */
export const STOPS_INSIDE = HALF - NOSE;
const STOPS_OUTSIDE = HALF + WALL_THICK + NOSE;

/** Is he stopped here by the wall at the back or on one of the sides? The front is open. */
function isWall(x: number, z: number): boolean {
  const side = Math.abs(x);
  if (side > STOPS_OUTSIDE || z < -STOPS_OUTSIDE || z > HALF) return false;
  return side > STOPS_INSIDE || z < -STOPS_INSIDE;
}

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
/** Somebody has levelled the ground of the village and of the car. So far around it the waves begin again. */
const LEVEL: readonly Circle[] = [
  { ...SQUARE, radius: 14 },
  { x: 22, z: 23.4, radius: 6 },
];
const SOFTLY = 9;
const HILL_HIGH = 2.4;

/** The height of the land that one sees, without the walls. */
export function groundAt(x: number, z: number): number {
  let waves = 0.35 * Math.sin(x * 0.17) * Math.cos(z * 0.14) * smooth(fromEdge(x, z) / FLAT);
  for (const level of LEVEL)
    waves *= smooth((Math.hypot(x - level.x, z - level.z) - level.radius) / SOFTLY);
  const plain = PLAIN + waves;
  const hill = HILL_HIGH * Math.exp(-((x - HILL.x) ** 2 + (z - HILL.z) ** 2) / 80);
  const lake = smooth((LAKE_REACH - fromLake(x, z)) / 4);
  const bottom = Math.min(plain, -0.26);
  return plain + hill + (bottom - plain) * lake;
}

/** How high one stands here. A wall is ground that is too high to climb. */
export function heightAt(x: number, z: number): number {
  if (isWall(x, z)) return WALL_TOP;
  return isInside(x, z) ? groundAt(x, z) : FLOOR;
}

/** Trees keep so far away from the walls and from the front edge. */
const EDGE = 1.6;
export const isMeadow = (x: number, z: number): boolean => fromEdge(x, z) > EDGE;

/** Here no tree may stand: around the sign at the front, at the ladder, and before the painted sun at the end of the last road. */
export const CLEARINGS: readonly Circle[] = [
  { ...SIGN_EDGE, radius: 5 },
  { ...LADDER, radius: 2.2 },
  { x: 8, z: -45, radius: 6 },
];

/** The feet of the props are in the way of somebody who walks around outside. */
const props = POSTS.flatMap((along) =>
  [1, 2, 3, 4].flatMap((out) => {
    const away = HALF + WALL_THICK + out;
    return [
      { x: along, z: -away, radius: 0.3 },
      { x: -away, z: along, radius: 0.3 },
      { x: away, z: along, radius: 0.3 },
    ];
  }),
);

/** What stands in the way at the borders of the world. */
export const AT_THE_BORDERS: readonly Circle[] = [
  ...[SIGN_EDGE, SIGN_SKY].flatMap((sign) => solidSign(sign, sign.width)),
  { ...LADDER, radius: 0.75 },
  ...props,
];
