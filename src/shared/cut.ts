import { type BufferGeometry, CylinderGeometry, Quaternion, Vector3 } from 'three/webgpu';
import { carve, NO_WOOD } from './wood.ts';

type Triple = readonly [x: number, y: number, z: number];

const UP = new Vector3(0, 1, 0);

/** A round post, a stick or a piece of a rope between two points. The fibres run along it. */
export function layRod(
  from: Triple,
  to: Triple,
  [below, above]: readonly [below: number, above: number],
  colour: number,
  shows = NO_WOOD,
  sides = 8,
): BufferGeometry {
  const start = new Vector3(...from);
  const way = new Vector3(...to).sub(start);
  const long = way.length();
  const turn = new Quaternion().setFromUnitVectors(UP, way.normalize());
  return carve(new CylinderGeometry(above, below, long, sides), colour, shows)
    .translate(0, long / 2, 0)
    .applyQuaternion(turn)
    .translate(...from);
}
