import type { BufferGeometry } from 'three/webgpu';
import { DEEP, HIGH, SUNK, WIDE } from './plan.ts';

/** At these heights the wall has corners, so the soft shadow can end between them. The first one is in the ground. */
export const WALL_LINES = [-SUNK, 0.1, 0.5, 1.2, HIGH];
/** How much light comes to the wall at each of them: little above the grass and under the roof. */
const LIGHT = [0.62, 0.62, 1, 1, 0.55];
const CLOSE = 0.001;

/** Paints the soft shadow of the ground and of the roof on the walls. The sun knows nothing about it. */
export function shadeWalls(house: BufferGeometry): BufferGeometry {
  const place = house.getAttribute('position');
  const colour = house.getAttribute('color');
  for (let i = 0; i < place.count; i++) {
    const isAtCorner =
      Math.abs(Math.abs(place.getX(i)) - WIDE / 2) < CLOSE &&
      Math.abs(Math.abs(place.getZ(i)) - DEEP / 2) < CLOSE;
    const line = WALL_LINES.findIndex((high) => Math.abs(high - place.getY(i)) < CLOSE);
    const light = LIGHT[line];
    if (!isAtCorner || light === undefined) continue;
    colour.setXYZ(i, colour.getX(i) * light, colour.getY(i) * light, colour.getZ(i) * light);
  }
  return house;
}
