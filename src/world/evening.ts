import { Color } from 'three/webgpu';
import { smooth } from '../core/curves.ts';

interface Way {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** The light of the evening, from the ground up to the top of the sky. */
const FROM_THE_GRASS = new Color(0x5d6a2c);
const FROM_THE_HORIZON = new Color(0xffd9a0);
const FROM_ABOVE = new Color(0x8fb8d8);
/** Around the sun the sky is brighter. */
const AROUND_THE_SUN = new Color(0xffa95c);
/** The way to the low sun behind the left shoulder of the camera, one unit long. Everybody takes it from here. */
export const SUN: Way = { x: -0.825, y: 0.383, z: 0.416 };
const GLOW = 1.6;

/** How much light comes from this direction, `way` is 1 long. */
export function lightFrom(way: Way): [red: number, green: number, blue: number] {
  const light =
    way.y > 0
      ? FROM_THE_HORIZON.clone().lerp(FROM_ABOVE, smooth(way.y * 1.5))
      : FROM_THE_HORIZON.clone().lerp(FROM_THE_GRASS, smooth(way.y * -6));
  const toSun = Math.max(0, way.x * SUN.x + way.y * SUN.y + way.z * SUN.z);
  if (way.y > -0.05) light.add(AROUND_THE_SUN.clone().multiplyScalar(toSun ** 6 * GLOW));
  return [light.r, light.g, light.b];
}
