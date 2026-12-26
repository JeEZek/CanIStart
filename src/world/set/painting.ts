import { abs, floor, fract, fwidth, hash, sin, smoothstep, vec2 } from 'three/tsl';
import {
  type Node,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
} from 'three/webgpu';
import { HALF } from '../map.ts';
import picture from './sky.webp';

type Value = Node<'float'>;

/** The picture is this many times darker than the sky, because a file cannot hold more light than 1. */
export const SKY_LIGHT = 4;
/** Here no cloud is above the mountains, from their highest point to the top. */
export const CLEAR = 48;
export const SKYLINE = 8;

/** Here the painter has stopped. The grass before it is 0.7 high. */
const HEM = { y: 1.3, wave: 0.13 };
/** Paint that has run down: one drip on every piece of this width, most of them short. */
const DRIP = { every: 0.62, wide: 0.05, long: 0.7 };

/** The painted evening sky. Its right end fits to its left one, so it goes on around the corner. */
export function loadSky(): Texture {
  const sky = new TextureLoader().load(picture);
  sky.colorSpace = SRGBColorSpace;
  sky.wrapS = RepeatWrapping;
  sky.anisotropy = 8;
  return sky;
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
