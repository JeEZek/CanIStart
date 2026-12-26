import { DataTexture, LinearFilter, RedFormat } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import type { Circle } from '../../core/walk.ts';
import { SUN } from '../evening.ts';
import { groundAt } from '../map.ts';
import { pointAt, SIDE, type Soil, STEP } from './soil.ts';

/** So high a usual tree is, and so wide its crown to one side. */
const TREE = { tall: 3.4, wide: 0.95, trunk: 0.12, crown: 0.16 };
/** The edge of a painted shadow is so soft, and in its middle so much of the sun is gone. */
const SOFT = 0.35;
const DARK = 0.92;
/** The hill makes some shadows longer. Farther than this none of them goes. */
const LONGEST = 12;
const PIECE = STEP * 0.7;

const flat = Math.hypot(SUN.x, SUN.z);
/** Away from the sun, and how far the light falls on one meter of this way. */
const WAY = { x: -SUN.x / flat, z: -SUN.z / flat };
const FALLS = SUN.y / flat;

/** How wide the shadow of a tree is at the place that the light reaches so high above its foot. */
function wideAt(height: number): number {
  const part = height / TREE.tall;
  if (part < TREE.crown) return TREE.trunk;
  // Round below and pointed above, so that it fits to a fir and to a leaf tree.
  return TREE.wide * Math.min(1, (part - TREE.crown) * 6) * Math.sqrt(Math.max(0, 1 - part));
}

/**
 * How much shade the trees throw on every point of the land, from 0 to 1. The sun never moves, so this has
 * to be calculated only once.
 */
export function shadeLand({ high }: Pick<Soil, 'high'>, trees: readonly Circle[]): Float32Array {
  const shade = new Float32Array(SIDE * SIDE);
  for (const { x, z } of trees) {
    const foot = groundAt(x, z);
    for (let far = 0; far < LONGEST; far += PIECE) {
      const middle = { x: x + WAY.x * far, z: z + WAY.z * far };
      const at = pointAt(middle.x, middle.z);
      if (at === null) break;
      const height = (high[at] ?? 0) - foot + far * FALLS;
      if (height < 0 || height > TREE.tall) continue;
      const wide = wideAt(height);
      const reach = wide + SOFT / 2;
      for (let aside = -reach; aside <= reach; aside += PIECE) {
        const beside = pointAt(middle.x - WAY.z * aside, middle.z + WAY.x * aside);
        if (beside === null) continue;
        const dark = DARK * smooth((wide - Math.abs(aside)) / SOFT + 0.5);
        shade[beside] = Math.max(shade[beside] ?? 0, dark);
      }
    }
  }
  return shade;
}

/** The same for the graphics card. */
export function createShadeMap(shade: Float32Array): DataTexture {
  const map = new DataTexture(new Uint8Array(shade.map((one) => one * 255)), SIDE, SIDE, RedFormat);
  map.magFilter = map.minFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}
