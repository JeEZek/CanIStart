import { CatmullRomCurve3, Vector3 } from 'three/webgpu';
import { TRAIL } from './trail.ts';

interface Road {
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

export const ROADS = {
  trail: build(0.78, TRAIL),
} satisfies Record<string, Road>;

const ALL: readonly Road[] = Object.values(ROADS);

/** How far a point is outside of the nearest road. On a road it is below 0. */
export function fromRoads(x: number, z: number): number {
  let nearest = Number.POSITIVE_INFINITY;
  for (const { wide, points } of ALL)
    for (const point of points)
      nearest = Math.min(nearest, Math.hypot(x - point.x, z - point.z) - wide);
  return nearest;
}
