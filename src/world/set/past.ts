import { MathUtils, type PerspectiveCamera, Vector3 } from 'three/webgpu';
import { FLOOR, HALF } from '../map.ts';

const look = new Vector3();

/**
 * The front of the world is open. Near a corner the camera stands before it and looks past the end of a side wall,
 * although the visitor is still inside. Then one sees what is behind the painted sky.
 */
export function seesPast(camera: PerspectiveCamera): boolean {
  const { x, y, z } = camera.position;
  const before = z - HALF;
  if (before <= 0) return false;
  const half = (camera.fov / 2) * MathUtils.DEG2RAD;
  const down = -Math.asin(camera.getWorldDirection(look).y);
  // The camera looks down, so it sees farthest to its sides at the foot of the wall, or at the lower edge of the picture.
  const below = Math.min(y - FLOOR, before * Math.tan(down + half));
  const deep = before * Math.cos(down) + below * Math.sin(down);
  return Math.abs(x) + deep * Math.tan(half) * camera.aspect > HALF;
}
