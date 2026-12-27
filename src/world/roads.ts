import { CatmullRomCurve3, Vector3 } from 'three/webgpu';
import { START } from './map.ts';
import { fromSquare } from './square.ts';
import { TRAIL } from './trail.ts';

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

/** The visitor comes from the front to the square, and from there the other roads begin. */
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
  trail: build(0.78, TRAIL),
  /** For everybody who likes to look around. It begins before the square and meets the trail again. */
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
    [-19.8, -7.8],
  ]),
} satisfies Record<string, Road>;

const ALL: readonly Road[] = Object.values(ROADS);

/** How far a point is outside of the nearest road and of the square. On them it is below 0. */
export function fromRoads(x: number, z: number): number {
  let nearest = fromSquare(x, z);
  for (const { wide, points } of ALL)
    for (const point of points)
      nearest = Math.min(nearest, Math.hypot(x - point.x, z - point.z) - wide);
  return nearest;
}
