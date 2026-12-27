import type { Point } from '../../world/map.ts';
import { ROADS, type Road } from '../../world/roads.ts';

/** He looks at the hand before he turns to the car. */
const AT_THE_HAND: Point = { x: -0.8, z: 30.6 };
/** Past the professor and the pizza, and back to the front of the square. */
const OVER_THE_SQUARE: readonly Point[] = [
  { x: 4, z: 11 },
  { x: -4, z: 11.4 },
  { x: -8, z: 7 },
  { x: 0, z: 13 },
];

const { toSquare, toCar, toLake, overMeadow, trail } = ROADS;

const nearest = ({ points }: Road, to: Point | undefined): number => {
  const ways = points.map((point) => (to ? Math.hypot(point.x - to.x, point.z - to.z) : 0));
  return ways.indexOf(Math.min(...ways));
};

/**
 * The way of the tour, past every broken thing: to the car, along the lake, over the square and the meadow,
 * and then on the trail to the back of the world.
 */
export const WAY: readonly Point[] = [
  ...toSquare.points.slice(0, nearest(toSquare, AT_THE_HAND)),
  ...toCar.points.slice(nearest(toCar, AT_THE_HAND)),
  ...toLake.points,
  ...OVER_THE_SQUARE,
  ...overMeadow.points,
  ...trail.points.slice(nearest(trail, overMeadow.points.at(-1))),
];
