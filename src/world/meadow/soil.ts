import { DataTexture, DataUtils, HalfFloatType, LinearFilter, RGBAFormat } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import { groundAt, HALF, HOUSES, type Spot, SQUARE } from '../map.ts';
import { PATHS, ROADS } from '../roads.ts';
import { fromSquare, pavedAt } from '../square.ts';
import { createNoise } from './noise.ts';

/** So many points of the land has one side of the picture, about 19 centimeters each. */
export const SIDE = 512;
export const STEP = (HALF * 2) / SIDE;
/** At its edge a road ends softly. */
const SOFT = 0.3;
/** Where it meets another one, both edges run into each other in a bow. It is so many times as large as half of the road. */
const BOW = 1.9;
/** Farther away from a road nobody asks how far it is. */
const FAR = 4;
/** Far away from the square nobody has to ask how far it is. */
const AROUND_SQUARE = SQUARE.radius + 14;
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

/** For every point of the land: how high it is, how much road there is and how thick the grass grows. */
export interface Soil {
  readonly high: Float32Array;
  readonly road: Float32Array;
  /** Which part of the cobblestones is there. */
  readonly paved: Float32Array;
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

/** The nearer one of two distances. If both are nearly the same, it is still a little nearer, and that makes the bow. */
function join(one: number, other: number, bow: number): number {
  const alike = Math.max(0, 1 - Math.abs(one - other) / bow);
  return Math.min(one, other) - (alike ** 2 * bow) / 4;
}

/** How far every point is from the edge of the roads and of the square. */
function measureRoads(paved: Float32Array): Float32Array {
  const away = new Float32Array(SIDE * SIDE).fill(FAR);
  around(SQUARE.x, SQUARE.z, AROUND_SQUARE, (at) => {
    const toSquare = fromSquare(placeOf(at % SIDE), placeOf(Math.floor(at / SIDE)));
    away[at] = Math.min(FAR, toSquare);
    paved[at] = pavedAt(toSquare);
  });
  const own = new Float32Array(away.length).fill(FAR);
  for (const { wide, points } of [...Object.values(ROADS), ...PATHS]) {
    const beside: number[] = [];
    const bow = wide * BOW;
    for (const { x, z } of points)
      around(x, z, wide + Math.max(bow, SOFT * 2), (at, far) => {
        const before = own[at] ?? FAR;
        if (before === FAR) beside.push(at);
        own[at] = Math.min(before, far - wide);
      });
    for (const at of beside) {
      away[at] = join(away[at] ?? FAR, own[at] ?? FAR, bow);
      own[at] = FAR;
    }
  }
  return away;
}

export function digSoil(floors: readonly Floor[] = []): Soil {
  const all = SIDE * SIDE;
  const soil = {
    high: new Float32Array(all),
    road: new Float32Array(all),
    paved: new Float32Array(all),
    grass: new Float32Array(all),
    bare: new Uint8Array(all),
  };
  const away = measureRoads(soil.paved);
  for (let at = 0; at < all; at++) {
    const x = placeOf(at % SIDE);
    const z = placeOf(Math.floor(at / SIDE));
    const high = groundAt(x, z);
    // The edge of a road is not quite straight.
    const edge = 0.09 * Math.sin(z * 2.3) + 0.06 * Math.sin(z * 5.1 + x * 3);
    const road = 1 - smooth(((away[at] ?? 0) - edge) / SOFT);
    soil.high[at] = high;
    soil.road[at] = road;
    soil.grass[at] = (1 - road) * smooth((high - DRY.from) / (DRY.to - DRY.from));
  }
  const clear = (at: number) => {
    soil.grass[at] = 0;
    soil.bare[at] = 1;
  };
  for (const { x, z } of HOUSES)
    around(x, z, HOUSE, (at, far) => {
      if (far < HOUSE) clear(at);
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

/**
 * The same for the graphics card: red is the height, blue the grass, and alpha are the spots.
 * Green is the road, from 1 to 2 with more and more cobblestones on it.
 */
export function createSoilMap({ high, road, paved, grass }: Soil): DataTexture {
  const data = new Uint16Array(SIDE * SIDE * 4);
  const noise = createNoise(9, SPOTS);
  const spotAt = (i: number) => (i / SIDE) * SPOTS;
  for (let at = 0; at < SIDE * SIDE; at++) {
    data[at * 4] = DataUtils.toHalfFloat(high[at] ?? 0);
    data[at * 4 + 1] = DataUtils.toHalfFloat((road[at] ?? 0) * (1 + (paved[at] ?? 0)));
    data[at * 4 + 2] = DataUtils.toHalfFloat(grass[at] ?? 0);
    const spot = noise(spotAt(at % SIDE), spotAt(Math.floor(at / SIDE)));
    data[at * 4 + 3] = DataUtils.toHalfFloat(spot * 0.5 + 0.5);
  }
  const map = new DataTexture(data, SIDE, SIDE, RGBAFormat, HalfFloatType);
  map.magFilter = map.minFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}
