import { DataTexture, DataUtils, HalfFloatType, LinearFilter, RGBAFormat } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import { groundAt, HALF } from '../map.ts';
import { TRAIL_POINTS } from '../trail.ts';

/** So many points of the land has one side of the picture, about 19 centimeters each. */
export const SIDE = 512;
const STEP = (HALF * 2) / SIDE;
const TRAIL = { wide: 0.78, soft: 0.3 };

/** For every point of the land: how high it is and how much trail there is. */
export interface Soil {
  readonly high: Float32Array;
  readonly trail: Float32Array;
}

/** Where point number `i` of a row or a column lies. */
const placeOf = (i: number) => (i + 0.5) * STEP - HALF;

/** Goes through all points that are not farther than `reach` from a place. */
function around(x: number, z: number, reach: number, visit: (at: number, away: number) => void) {
  const from = (middle: number) => Math.max(0, Math.floor((middle - reach + HALF) / STEP));
  const to = (middle: number) => Math.min(SIDE - 1, Math.ceil((middle + reach + HALF) / STEP));
  for (let row = from(z); row <= to(z); row++)
    for (let column = from(x); column <= to(x); column++)
      visit(row * SIDE + column, Math.hypot(placeOf(column) - x, placeOf(row) - z));
}

export function digSoil(): Soil {
  const all = SIDE * SIDE;
  const soil = { high: new Float32Array(all), trail: new Float32Array(all) };
  const fromTrail = new Float32Array(all).fill(Number.POSITIVE_INFINITY);
  const reach = TRAIL.wide + TRAIL.soft + STEP;
  for (const { x, z } of TRAIL_POINTS)
    around(x, z, reach, (at, away) => {
      fromTrail[at] = Math.min(fromTrail[at] ?? away, away);
    });
  for (let at = 0; at < all; at++) {
    const x = placeOf(at % SIDE);
    const z = placeOf(Math.floor(at / SIDE));
    // The edge of the trail is not quite straight.
    const edge = TRAIL.wide + 0.09 * Math.sin(z * 2.3) + 0.06 * Math.sin(z * 5.1 + x * 3);
    soil.high[at] = groundAt(x, z);
    soil.trail[at] = 1 - smooth(((fromTrail[at] ?? reach) - edge) / TRAIL.soft);
  }
  return soil;
}

/** The same for the graphics card: red is the height, green the trail. */
export function createSoilMap({ high, trail }: Soil): DataTexture {
  const data = new Uint16Array(SIDE * SIDE * 4);
  for (let at = 0; at < SIDE * SIDE; at++) {
    data[at * 4] = DataUtils.toHalfFloat(high[at] ?? 0);
    data[at * 4 + 1] = DataUtils.toHalfFloat(trail[at] ?? 0);
  }
  const map = new DataTexture(data, SIDE, SIDE, RGBAFormat, HalfFloatType);
  map.magFilter = map.minFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}
