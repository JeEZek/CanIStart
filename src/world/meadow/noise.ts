import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three/webgpu';
import { dice } from '../dice.ts';

const SIDE = 256;
/** So many bumps one layer of the picture has from edge to edge: grain, dust and two directions of ripples. */
const LAYERS = [28, 92, 8, 8];
/** The picture lies on the ground again and again, one piece of it is so many units wide. */
export const NOISE_WIDE = 4;
/** The ripples have so many bumps in one picture. */
export const RIPPLES_IN_A_PICTURE = 8;
/** Most of the hills reach about half of the full height, so they are made higher. */
const STRONG = 1.48;

const soft = (part: number) => part * part * part * (part * (part * 6 - 15) + 10);

/** Soft hills and valleys around 0, about one for every unit. After `period` units they begin again. */
export function createNoise(seed: number, period: number): (x: number, y: number) => number {
  const roll = dice(seed);
  const turns = Float32Array.from({ length: period * period }, () => roll() * Math.PI * 2);
  const slopeX = turns.map(Math.cos);
  const slopeY = turns.map(Math.sin);
  const wrap = (i: number) => ((i % period) + period) % period;
  /** What the slope at one corner says about a place that is so far away from it. */
  const lift = (corner: number, x: number, y: number) =>
    (slopeX[corner] ?? 0) * x + (slopeY[corner] ?? 0) * y;
  return (x, y) => {
    const column = Math.floor(x);
    const row = Math.floor(y);
    const right = x - column;
    const up = y - row;
    const [west, east] = [wrap(column), wrap(column + 1)];
    const [near, far] = [wrap(row) * period, wrap(row + 1) * period];
    const across = soft(right);
    const nearWest = lift(near + west, right, up);
    const farWest = lift(far + west, right, up - 1);
    const low = nearWest + (lift(near + east, right - 1, up) - nearWest) * across;
    const high = farWest + (lift(far + east, right - 1, up - 1) - farWest) * across;
    return (low + (high - low) * soft(up)) * STRONG;
  };
}

/** Four kinds of noise in one small picture that can be repeated. It is painted once, a formula would run for every pixel. */
export function paintNoise(): DataTexture {
  const pixels = new Uint8ClampedArray(SIDE * SIDE * 4);
  LAYERS.forEach((bumps, layer) => {
    const noise = createNoise(layer + 3, bumps);
    for (let i = 0; i < SIDE * SIDE; i++) {
      const x = ((i % SIDE) / SIDE) * bumps;
      const y = (Math.floor(i / SIDE) / SIDE) * bumps;
      pixels[i * 4 + layer] = (noise(x, y) * 0.5 + 0.5) * 255;
    }
  });
  const picture = new DataTexture(new Uint8Array(pixels.buffer), SIDE, SIDE);
  picture.wrapS = picture.wrapT = RepeatWrapping;
  picture.minFilter = LinearMipmapLinearFilter;
  picture.magFilter = LinearFilter;
  picture.generateMipmaps = true;
  picture.anisotropy = 2;
  picture.needsUpdate = true;
  return picture;
}
