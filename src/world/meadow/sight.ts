import { MathUtils, type PerspectiveCamera, Vector3 } from 'three/webgpu';
import { groundAt } from '../map.ts';

/** What the camera sees of the ground. It always looks to the back, to -Z. */
export interface Eye {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** How far the picture reaches to one side, one meter in front of the camera. */
  readonly wide: number;
  /** How much it looks down: 0 straight ahead, 1 straight down. */
  readonly down: number;
  /** How far ahead the ground comes into the picture from below. */
  readonly begins: number;
}

/** So high everything grows. Its tips are in the picture before its roots. */
const TALL = 0.3;
const PIECE = 0.25;
/** The ground is looked at in the middle of the picture and at both of its sides. */
const ASIDE = [-1, 0, 1];
const way = new Vector3();

/**
 * How far the picture reaches to one side, so far ahead on the ground. Whoever looks down from high above
 * sees more beside him.
 */
export const sideAt = ({ y, wide, down }: Omit<Eye, 'begins'>, ahead: number): number =>
  (ahead * Math.sqrt(1 - down * down) + Math.max(0, y) * down) * wide;

/** Follows the lower edge of the picture down to the ground. `steep` is how far it falls on one meter ahead. */
function findGround(eye: Omit<Eye, 'begins'>, steep: number, sight: number): number {
  for (let ahead = 0; ahead < sight; ahead += PIECE)
    for (const side of ASIDE) {
      const ground = groundAt(eye.x + side * sideAt(eye, ahead), eye.z - ahead);
      if (eye.y - ahead * steep < ground + TALL) return Math.max(0, ahead - PIECE);
    }
  return sight;
}

/** `sight` is how far it is worth to look. */
export function lookFrom(camera: PerspectiveCamera, sight: number): Eye {
  const { x, y, z } = camera.position;
  const half = (camera.fov / 2) * MathUtils.DEG2RAD;
  const down = Math.max(0, -camera.getWorldDirection(way).y);
  const eye = { x, y, z, wide: Math.tan(half) * camera.aspect, down };
  const steepest = Math.PI / 2 - 0.05;
  return {
    ...eye,
    begins: findGround(eye, Math.tan(Math.min(half + Math.asin(down), steepest)), sight),
  };
}
