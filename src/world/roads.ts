import { CatmullRomCurve3, Vector3 } from 'three/webgpu';
import { HOUSES, type Point, START } from './map.ts';
import { fromSquare, SQUARE_EDGE } from './square.ts';

export interface Road {
  /** From its middle to its edge. The wider it is, the more people take it. */
  readonly wide: number;
  /** About half a unit from one to the next. */
  readonly points: readonly Vector3[];
}

const PIECE = 0.5;

function build(wide: number, bends: readonly (readonly [x: number, z: number])[]): Road {
  const curve = new CatmullRomCurve3(bends.map(([x, z]) => new Vector3(x, 0, z)));
  return { wide, points: curve.getSpacedPoints(Math.round(curve.getLength() / PIECE)) };
}

/**
 * The visitor comes from the front to the square, and from there one road leads to every thing.
 * The camera always looks to the back, so nearly all roads go there: their goal lies ahead and can be seen.
 */
export const ROADS = {
  toSquare: build(1.05, [
    [-0.6, 47.9],
    [START.x, START.z],
    [1.1, 37],
    [0.9, 33.4],
    [-1.4, 29.4],
    [-2.2, 25.4],
    [-1.2, 20.8],
    [0.2, 17],
    [0.6, 12],
  ]),
  /** The car stands on a short road of its own, between the end of this one and the beginning of the next. */
  toCar: build(0.75, [
    [0.8, 32.8],
    [6, 33.9],
    [12, 33.6],
    [16.8, 31.2],
    [19.2, 27.8],
    [18.8, 24.4],
  ]),
  toLake: build(0.85, [
    [27, 23.4],
    [30.6, 20.8],
    [32, 15.6],
    [30, 10.8],
    [25, 9.9],
    [19.6, 11.6],
    [14.4, 10.6],
    [8.4, 7.6],
  ]),
  toLighthouse: build(0.85, [
    [5.4, -1.8],
    [10.4, -6.8],
    [14.2, -11.4],
    [16.2, -17],
    [15, -24],
    [16.4, -30],
    [19.2, -33.8],
  ]),
  street: build(1.05, [
    [1.4, -3],
    [2.2, -9],
    [3.6, -14],
    [4.7, -18.8],
  ]),
  toSky: build(0.7, [
    [2.6, -11],
    [0.2, -15.4],
    [-2.8, -21],
    [-2.8, -28],
    [0.6, -34],
    [4.6, -39.6],
    [7, -46.4],
  ]),
  toForest: build(0.75, [
    [-5.6, 0],
    [-10.4, -3.2],
    [-16.4, -4.6],
    [-23.4, -6],
    [-28.6, -9.8],
    [-31, -15.4],
    [-28.8, -21],
    [-32.4, -26.6],
    [-32.2, -32.6],
    [-27.4, -37.2],
    [-20.4, -38.2],
    [-13.4, -36],
    [-7.6, -32],
    [-3.2, -26.4],
  ]),
  overMeadow: build(0.6, [
    [-1.4, 21.8],
    [-5.6, 18.2],
    [-12, 15.8],
    [-18.6, 16.8],
    [-25.4, 18.4],
    [-32, 15.2],
    [-34.6, 7.6],
    [-32.6, 0],
    [-27.6, -4.4],
    [-21.6, -5.9],
  ]),
} satisfies Record<string, Road>;

/** The door of a house, seen from its middle, and how narrow the path is that begins there. */
const DOOR = { right: -0.48, before: 1.35, wide: 0.3 };
/** Whoever lives farther away from everybody else goes through the grass. */
const LONGEST = 8;

/** From every door in the village a narrow path goes to the nearest road, or to the square. */
export const PATHS: readonly Road[] = HOUSES.flatMap(({ x, z, turn }) => {
  const at = (right: number, near: number) => ({
    x: x + right * Math.cos(turn) + near * Math.sin(turn),
    z: z - right * Math.sin(turn) + near * Math.cos(turn),
  });
  const door = at(DOOR.right, DOOR.before);
  const away = (point: Point) => Math.hypot(point.x - door.x, point.z - door.z);
  const roads = [...Object.values(ROADS).flatMap(({ points }) => points), ...SQUARE_EDGE];
  const goal = roads.reduce((best, point) => (away(point) < away(best) ? point : best));
  if (away(goal) > LONGEST) return [];
  const bend = at(DOOR.right, DOOR.before + away(goal) * 0.4);
  return [
    build(
      DOOR.wide,
      [at(DOOR.right, 0.9), bend, goal].map((one) => [one.x, one.z]),
    ),
  ];
});

const ALL: readonly Road[] = [...Object.values(ROADS), ...PATHS];

/** How far a point is outside of the nearest road and of the square. On them it is below 0. */
export function fromRoads(x: number, z: number): number {
  let nearest = fromSquare(x, z);
  for (const { wide, points } of ALL)
    for (const point of points)
      nearest = Math.min(nearest, Math.hypot(x - point.x, z - point.z) - wide);
  return nearest;
}
