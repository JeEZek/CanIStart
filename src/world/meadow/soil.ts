import { DataTexture, DataUtils, HalfFloatType, LinearFilter, RGBAFormat } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import { groundAt, HALF, HOUSES, type Spot } from '../map.ts';
import { TRAIL_POINTS } from '../trail.ts';
import { createNoise } from './noise.ts';

/** So many points of the land has one side of the picture, about 19 centimeters each. */
export const SIDE = 512;
export const STEP = (HALF * 2) / SIDE;
const TRAIL = { wide: 0.78, soft: 0.3 };
/** Grass begins so far above the water. */
const DRY = { from: 0.24, to: 0.42 };
const HOUSE = 1.7;
/** Blades are high and lean, so they keep a little away from a floor. */
const BESIDE = 0.12;
/** Dark and light patches of grass, so many of them from one side of the land to the other. */
const SPOTS = 43;

/** Something has a floor of its own, for example the car its road. No grass grows through it. */
export interface Floor extends Spot {
  readonly wide: number;
  readonly deep: number;
}

/** For every point of the land: how high it is, how much trail there is and how thick the grass grows. */
export interface Soil {
  readonly high: Float32Array;
  readonly trail: Float32Array;
  readonly grass: Float32Array;
  /** 1 where something has a floor of its own. */
  readonly bare: Uint8Array;
}

/** The number of the point at a place. Outside of the land there is none. */
export function pointAt(x: number, z: number): number | null {
  const column = Math.floor((x + HALF) / STEP);
  const row = Math.floor((z + HALF) / STEP);
  const isOnLand = Math.min(column, row) >= 0 && Math.max(column, row) < SIDE;
  return isOnLand ? row * SIDE + column : null;
}

/** What one of these lists says about a place. */
export function soilAt(list: Soil[keyof Soil], x: number, z: number): number {
  const at = pointAt(x, z);
  return at === null ? 0 : (list[at] ?? 0);
}

/** Where point number `i` of a row or a column lies. */
export const placeOf = (i: number) => (i + 0.5) * STEP - HALF;

/** Goes through all points that are not farther than `reach` from a place. */
function around(x: number, z: number, reach: number, visit: (at: number, away: number) => void) {
  const from = (middle: number) => Math.max(0, Math.floor((middle - reach + HALF) / STEP));
  const to = (middle: number) => Math.min(SIDE - 1, Math.ceil((middle + reach + HALF) / STEP));
  for (let row = from(z); row <= to(z); row++)
    for (let column = from(x); column <= to(x); column++)
      visit(row * SIDE + column, Math.hypot(placeOf(column) - x, placeOf(row) - z));
}

export function digSoil(floors: readonly Floor[] = []): Soil {
  const all = SIDE * SIDE;
  const soil = {
    high: new Float32Array(all),
    trail: new Float32Array(all),
    grass: new Float32Array(all),
    bare: new Uint8Array(all),
  };
  const fromTrail = new Float32Array(all).fill(Number.POSITIVE_INFINITY);
  const reach = TRAIL.wide + TRAIL.soft + STEP;
  for (const { x, z } of TRAIL_POINTS)
    around(x, z, reach, (at, away) => {
      fromTrail[at] = Math.min(fromTrail[at] ?? away, away);
    });
  for (let at = 0; at < all; at++) {
    const x = placeOf(at % SIDE);
    const z = placeOf(Math.floor(at / SIDE));
    const high = groundAt(x, z);
    // The edge of the trail is not quite straight.
    const edge = TRAIL.wide + 0.09 * Math.sin(z * 2.3) + 0.06 * Math.sin(z * 5.1 + x * 3);
    const trail = 1 - smooth(((fromTrail[at] ?? reach) - edge) / TRAIL.soft);
    soil.high[at] = high;
    soil.trail[at] = trail;
    soil.grass[at] = (1 - trail) * smooth((high - DRY.from) / (DRY.to - DRY.from));
  }
  const clear = (at: number) => {
    soil.grass[at] = 0;
    soil.bare[at] = 1;
  };
  for (const { x, z } of HOUSES)
    around(x, z, HOUSE, (at, away) => {
      if (away < HOUSE) clear(at);
    });
  for (const { x, z, turn, wide, deep } of floors)
    around(x, z, Math.hypot(wide, deep) / 2 + BESIDE, (at) => {
      const right = placeOf(at % SIDE) - x;
      const near = placeOf(Math.floor(at / SIDE)) - z;
      const across = Math.abs(right * Math.cos(turn) - near * Math.sin(turn));
      const along = Math.abs(right * Math.sin(turn) + near * Math.cos(turn));
      if (across < wide / 2 + BESIDE && along < deep / 2 + BESIDE) clear(at);
    });
  return soil;
}

/** The same for the graphics card: red is the height, green the trail, blue the grass, and alpha are the spots. */
export function createSoilMap({ high, trail, grass }: Soil): DataTexture {
  const data = new Uint16Array(SIDE * SIDE * 4);
  const noise = createNoise(9, SPOTS);
  const spotAt = (i: number) => (i / SIDE) * SPOTS;
  for (let at = 0; at < SIDE * SIDE; at++) {
    data[at * 4] = DataUtils.toHalfFloat(high[at] ?? 0);
    data[at * 4 + 1] = DataUtils.toHalfFloat(trail[at] ?? 0);
    data[at * 4 + 2] = DataUtils.toHalfFloat(grass[at] ?? 0);
    const spot = noise(spotAt(at % SIDE), spotAt(Math.floor(at / SIDE)));
    data[at * 4 + 3] = DataUtils.toHalfFloat(spot * 0.5 + 0.5);
  }
  const map = new DataTexture(data, SIDE, SIDE, RGBAFormat, HalfFloatType);
  map.magFilter = map.minFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}
