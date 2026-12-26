import { MathUtils, type PerspectiveCamera, Vector3 } from 'three/webgpu';

/** What the camera sees of the ground. It always looks to the back, to -Z. */
export interface Eye {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** How far the picture reaches to one side, one meter in front of the camera. */
  readonly wide: number;
  /** How much it looks down: 0 straight ahead, 1 straight down. */
  readonly down: number;
}

const way = new Vector3();

/**
 * How far the picture reaches to one side, so far ahead on the ground. Whoever looks down from high above
 * sees more beside him.
 */
export const sideAt = ({ y, wide, down }: Eye, ahead: number): number =>
  (ahead * Math.sqrt(1 - down * down) + Math.max(0, y) * down) * wide;

export function lookFrom(camera: PerspectiveCamera): Eye {
  const { x, y, z } = camera.position;
  const half = (camera.fov / 2) * MathUtils.DEG2RAD;
  const down = Math.max(0, -camera.getWorldDirection(way).y);
  return { x, y, z, wide: Math.tan(half) * camera.aspect, down };
}
