import { abs, floor, fract, fwidth, hash, sin, smoothstep, vec2 } from 'three/tsl';
import { CanvasTexture, Color, type Node, RepeatWrapping, SRGBColorSpace } from 'three/webgpu';
import { WHITE } from '../../shared/colours.ts';
import { HALF } from '../map.ts';
import { BLUE_SKY, FAR_MOUNTAINS, NEAR_MOUNTAINS, PALE_SKY } from './colours.ts';

type Value = Node<'float'>;

const PIXELS = 32;

interface Cloud {
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

/**
 * The low ones are seen by somebody who runs, the high ones only from high above.
 * None goes over the edge, because the side walls have no clouds.
 */
const CLOUDS: readonly Cloud[] = [
  { x: 6, y: 6.6, size: 0.9 },
  { x: 21, y: 10.5, size: 1.7 },
  { x: 34, y: 6.2, size: 1 },
  { x: 47, y: 14.5, size: 2.2 },
  { x: 60, y: 7.2, size: 1.2 },
  { x: 72, y: 11.5, size: 1.6 },
  { x: 86, y: 6.4, size: 0.9 },
  { x: 90, y: 15, size: 1.9 },
];
/** Here no cloud is above the mountains, from their highest point to the top. */
export const CLEAR = 55;
export const SKYLINE = 5.9;
/** The round parts of a cloud. It is flat below. */
const PUFFS = [
  { x: -2.1, y: 0.35, radius: 0.75 },
  { x: -0.9, y: 0.9, radius: 1.15 },
  { x: 0.6, y: 1.1, radius: 1.35 },
  { x: 1.9, y: 0.55, radius: 0.95 },
];

interface Mountains {
  readonly colour: number;
  readonly low: number;
  readonly high: number;
  /** How many whole waves the ridge has on one wall, so that the end fits to the beginning. */
  readonly waves: readonly [number, number, number];
}
const MOUNTAINS: readonly Mountains[] = [
  { colour: FAR_MOUNTAINS, low: 3.4, high: 2.4, waves: [5, 13, 31] },
  { colour: NEAR_MOUNTAINS, low: 2.1, high: 1.7, waves: [7, 11, 23] },
];

/** Here the painter has stopped. The grass before it is 0.7 high. */
const HEM = { y: 1.3, wave: 0.13 };
/** Paint that has run down: one drip on every piece of this width, most of them short. */
const DRIP = { every: 0.62, wide: 0.05, long: 0.7 };

const css = (colour: number) => new Color(colour).getStyle();
/** A zigzag between 0 and 1 with points at the top. */
const peak = (part: number) => 1 - Math.abs((((part % 1) + 1) % 1) * 2 - 1);

type Pen = CanvasRenderingContext2D;

function paintSky(pen: Pen, wide: number, bottom: number, top: number): void {
  const sky = pen.createLinearGradient(0, bottom, 0, top);
  sky.addColorStop(0.1, css(PALE_SKY));
  sky.addColorStop(0.75, css(BLUE_SKY));
  pen.fillStyle = sky;
  pen.fillRect(0, bottom, wide, top - bottom);
}

function paintMountains(pen: Pen, wide: number, bottom: number): void {
  for (const { colour, low, high, waves } of MOUNTAINS) {
    const [slow, middle, quick] = waves;
    pen.fillStyle = css(colour);
    pen.beginPath();
    pen.moveTo(0, bottom);
    for (let x = 0; x <= wide; x += 0.25) {
      const at = x / wide;
      const ridge = peak(at * slow) * 0.6 + peak(at * middle) * 0.3 + peak(at * quick) * 0.1;
      pen.lineTo(x, low + ridge * high);
    }
    pen.lineTo(wide, bottom);
    pen.fill();
  }
}

function paintClouds(pen: Pen): void {
  pen.fillStyle = css(WHITE);
  for (const { x, y, size } of CLOUDS) {
    pen.beginPath();
    for (const puff of PUFFS) {
      pen.moveTo(x + puff.x * size, y);
      const radius = puff.radius * size;
      const flat = Math.asin(Math.min(1, (puff.y * size) / radius));
      pen.arc(x + puff.x * size, y + puff.y * size, radius, -flat, Math.PI + flat);
    }
    pen.rect(x - 2.6 * size, y, 5.1 * size, 0.5 * size);
    pen.fill();
  }
}

/** The painted sky. Its right end fits to its left one, so it goes on around the corner. */
export function paintCloth(wide: number, bottom: number, top: number): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = wide * PIXELS;
  canvas.height = Math.round((top - bottom) * PIXELS);
  const pen = canvas.getContext('2d');
  if (pen) {
    // From here on everything is measured in the units of the world, and up is up.
    pen.setTransform(PIXELS, 0, 0, -PIXELS, 0, top * PIXELS);
    paintSky(pen, wide, bottom, top);
    paintMountains(pen, wide, bottom);
    paintClouds(pen);
  }
  const cloth = new CanvasTexture(canvas);
  cloth.colorSpace = SRGBColorSpace;
  cloth.wrapS = RepeatWrapping;
  cloth.anisotropy = 8;
  return cloth;
}

/** 1 up to this distance, then 0, with a soft edge of one pixel. */
export const within = (distance: Value, reach: Value | number) =>
  smoothstep(fwidth(distance).negate(), fwidth(distance), distance.sub(reach)).oneMinus();

/** Is there paint? Not on the last strip above the grass, only some drips reach into it. */
export function paintedAt(along: Value, y: Value): Value {
  const piece = floor(along.div(DRIP.every)).add(HALF * 2);
  const middle = hash(piece).mul(0.5).add(0.25);
  const long = hash(piece.add(500)).pow(2).mul(DRIP.long);
  const aside = abs(fract(along.div(DRIP.every)).sub(middle)).mul(DRIP.every);
  const hem = sin(along.mul(0.9))
    .add(sin(along.mul(2.3)))
    .mul(HEM.wave / 2)
    .add(HEM.y);
  // The end of a drip is round.
  const below = hem.sub(long).sub(y).max(0);
  const drip = within(vec2(aside, below).length(), DRIP.wide);
  return within(hem.sub(y), 0).max(drip);
}
