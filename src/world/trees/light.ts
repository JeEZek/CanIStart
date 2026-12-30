import { attribute, dot, mix, normalLocal, varying, vec3 } from 'three/tsl';
import type { Node } from 'three/webgpu';
import { colourNode } from '../../shared/colourNode.ts';
import { toClay } from '../building/clay.ts';
import { SKY_STRENGTH } from '../daylight.ts';
import { lightFrom, SUN } from '../evening.ts';

type Colour = readonly [red: number, green: number, blue: number];

/**
 * The evening light on the trees. The usual material calculates all of it for every pixel, and leaves lie over leaves
 * many times. Here the corners of the cards know how bright they are, and only the shadow is left for the pixels.
 */
const BARK = 0x5a4230;
/** Leaves and needles shine a little, mostly with the light of the sky. */
const SHINE = vec3(0.015, 0.025, 0.045);
/** So much of the sun comes through to the leaves, the rest stays on the twigs before them. */
const SUN_COMES = 0.88;
/** How bright red, green and blue are for the eye. */
const EYE: Colour = [0.21, 0.72, 0.07];
/** So many looks at the sky, evenly to all sides, tell how much light comes from there. */
const LOOKS = 600;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

type Way = { readonly x: number; readonly y: number; readonly z: number };

/** The light that falls from the whole sky on a surface that looks this way. */
function skyOn(way: Way): Colour {
  const sum = [0, 0, 0];
  let weight = 0;
  for (let i = 0; i < LOOKS; i++) {
    const y = 1 - (2 * i + 1) / LOOKS;
    const flat = Math.sqrt(1 - y * y);
    const from = { x: Math.cos(i * GOLDEN_ANGLE) * flat, y, z: Math.sin(i * GOLDEN_ANGLE) * flat };
    const counts = Math.max(0, from.x * way.x + from.y * way.y + from.z * way.z);
    lightFrom(from).forEach((light, k) => {
      sum[k] = (sum[k] ?? 0) + light * counts;
    });
    weight += counts;
  }
  const [red = 0, green = 0, blue = 0] = sum.map((light) => (light / weight) * SKY_STRENGTH);
  return [red, green, blue];
}

const SIDES = {
  x: [skyOn({ x: -1, y: 0, z: 0 }), skyOn({ x: 1, y: 0, z: 0 })],
  y: [skyOn({ x: 0, y: -1, z: 0 }), skyOn({ x: 0, y: 1, z: 0 })],
  z: [skyOn({ x: 0, y: 0, z: -1 }), skyOn({ x: 0, y: 0, z: 1 })],
} as const;
const ALL_SIDES = Object.values(SIDES).flat();
const middle = (k: 0 | 1 | 2) => ALL_SIDES.reduce((sum, side) => sum + side[k], 0) / 6;
/** The light of the sky from all sides together. The pictures of the trees only say how much of it there is. */
export const SKY: Colour = [middle(0), middle(1), middle(2)];

export const TO_SUN = vec3(SUN.x, SUN.y, SUN.z);

/** The light of the sky for every direction, mixed from the six main ones. */
function skyFrom(normal: Node<'vec3'>): Node<'vec3'> {
  const part = normal.mul(normal);
  const side = (at: Node<'float'>, [from, to]: readonly [Colour, Colour]) =>
    at.lessThan(0).select(vec3(...from), vec3(...to));
  return side(normal.x, SIDES.x)
    .mul(part.x)
    .add(side(normal.y, SIDES.y).mul(part.y))
    .add(side(normal.z, SIDES.z).mul(part.z));
}

/** How much of the sun and how much light of the sky comes to a corner of a tree with cards. */
export function lightOnCards(): { sun: Node<'float'>; sky: Node<'vec3'> } {
  const normal = normalLocal.normalize();
  const open = attribute<'vec2'>('look', 'vec2').x;
  return {
    sun: varying(dot(normal, TO_SUN).max(0).mul(SUN_COMES)),
    sky: varying(skyFrom(normal).mul(open.clamp(0, 1))),
  };
}

/** Light of the sky as a part of `SKY`. */
export const partOfSky = (light: Node<'vec3'>): Node<'float'> =>
  dot(light, vec3(...EYE)).div(EYE.reduce((sum, weight, k) => sum + weight * (SKY[k] ?? 0), 0));

/** The colour of a place of a tree without any light on it. */
export const paint = (leaf: Node<'vec3'>, isWood: Node<'float'>): Node<'vec3'> =>
  toClay(mix(leaf, colourNode(BARK), isWood).add(SHINE));
