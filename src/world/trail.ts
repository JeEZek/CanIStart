import { CatmullRomCurve3, Vector3 } from 'three/webgpu';
import { START } from './map.ts';

/** The trail bends like a river, from the front to the back of the world. It passes every broken thing. */
const BENDS: readonly (readonly [x: number, z: number])[] = [
  [-0.6, 47.9],
  [START.x, START.z],
  [1.2, 34],
  [2.5, 28],
  [9, 25],
  [9.4, 19.5],
  [1.5, 15],
  [2.4, 8.5],
  [5, 2],
  [5.9, -1.6],
  [2.6, -4.2],
  [-2.5, -3.2],
  [-8, -2],
  [-16, -4],
  [-20.5, -9.5],
  [-18.5, -15.5],
  [-9, -18.8],
  [-1.5, -22],
  [2, -28],
  [1.8, -35],
  [6, -41],
  [7, -46.4],
];
const PIECE = 0.5;

const curve = new CatmullRomCurve3(BENDS.map(([x, z]) => new Vector3(x, 0, z)));

/** Points along the trail, about half a unit from one to the next. */
export const TRAIL_POINTS: readonly Vector3[] = curve.getSpacedPoints(
  Math.round(curve.getLength() / PIECE),
);

/** How far a point is from the middle of the trail. */
export function fromTrail(x: number, z: number): number {
  let nearest = Number.POSITIVE_INFINITY;
  for (const point of TRAIL_POINTS)
    nearest = Math.min(nearest, Math.hypot(x - point.x, z - point.z));
  return nearest;
}
