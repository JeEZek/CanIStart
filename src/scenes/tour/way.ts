import type { Point } from '../../world/map.ts';
import { ROADS, type Road } from '../../world/roads.ts';

/** He looks at the hand before he turns to the car. */
const AT_THE_HAND: Point = { x: -0.8, z: 30.6 };
/** Past the professor and the pizza to the other side of the square. */
const OVER_THE_SQUARE: readonly Point[] = [
  { x: 4, z: 11 },
  { x: -4, z: 11.4 },
  { x: -8, z: 7 },
  { x: -7.4, z: 2 },
];

const { toSquare, toCar, toLake, toForest, toSky, street, toLighthouse } = ROADS;

const nearest = ({ points }: Road, to: Point | undefined): number => {
  const ways = points.map((point) => (to ? Math.hypot(point.x - to.x, point.z - to.z) : 0));
  return ways.indexOf(Math.min(...ways));
};
/** The piece of a road between the places where two others leave it. He may also take it backwards. */
function between(road: Road, one: Road, other: Road): readonly Point[] {
  const from = nearest(road, one.points.at(-1));
  const to = nearest(road, other.points[0]);
  const piece = road.points.slice(Math.min(from, to), Math.max(from, to) + 1);
  return from < to ? piece : piece.toReversed();
}

/**
 * The way of the tour, once around the square: past every broken thing, over the open field, along the lake,
 * through the village and the thick forest, and in the end up to the lighthouse.
 */
export const WAY: readonly Point[] = [
  ...toSquare.points.slice(0, nearest(toSquare, AT_THE_HAND)),
  ...toCar.points.slice(nearest(toCar, AT_THE_HAND)),
  ...toLake.points,
  ...OVER_THE_SQUARE,
  ...toForest.points,
  ...between(toSky, toForest, toSky),
  ...street.points.slice(nearest(street, toSky.points[0])),
  ...street.points.toReversed(),
  ...toLighthouse.points,
];
