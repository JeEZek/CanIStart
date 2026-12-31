import { MathUtils, type PerspectiveCamera } from 'three/webgpu';
import { HALF } from '../map.ts';

/**
 * The front of the world is open. Near a corner the camera stands before it and looks past the end of a side wall,
 * although the visitor is still inside. Then one sees what is behind the painted sky.
 */
export function seesPast({ position: { x, z }, fov, aspect }: PerspectiveCamera): boolean {
  const before = z - HALF;
  const beside = before * Math.tan((fov / 2) * MathUtils.DEG2RAD) * aspect;
  return before > 0 && Math.abs(x) + beside > HALF;
}
