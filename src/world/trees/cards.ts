import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Quaternion,
  Vector3,
} from 'three/webgpu';
import { CELLS } from './picture.ts';

/** What a corner belongs to: cards have holes, the inside has none, and wood has its own colour. */
const CARD = 0;
const INSIDE = 0.5;
const WOOD = 1;

/** A small flat piece of a tree with a twig on it. */
export interface Card {
  readonly middle: Vector3;
  /** Along its width and along its height, as long as the card. The twig grows along `up`. */
  readonly right: Vector3;
  readonly up: Vector3;
  /** The light falls on a card as if it were a part of a ball around this point, so a crown looks round and soft. */
  readonly around: Vector3;
  /** Which twig of the picture. */
  readonly cell: number;
  /** How much light comes to the foot of the twig and to its tip. Inside of a tree it is dark. */
  readonly light: readonly [foot: number, tip: number];
}

const CORNERS = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;

const byDepth = (one: Card, other: Card) => other.middle.z - one.middle.z;

/**
 * `look` says how much light comes to a corner and what it belongs to. The camera never turns around, so the cards
 * at the front come first. Then the graphics card need not paint what is hidden behind them.
 */
export function buildCards(cards: readonly Card[]): BufferGeometry {
  const places: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const looks: number[] = [];
  const faces: number[] = [];
  const at = new Vector3();
  for (const { middle, right, up, around, cell, light } of cards.toSorted(byDepth)) {
    const first = places.length / 3;
    const row = Math.floor(cell / CELLS);
    for (const [u, v] of CORNERS) {
      at.copy(middle)
        .addScaledVector(right, u - 0.5)
        .addScaledVector(up, v - 0.5);
      places.push(...at.toArray());
      normals.push(...at.sub(around).normalize().toArray());
      uvs.push(((cell % CELLS) + u) / CELLS, 1 - (row + 1 - v) / CELLS);
      looks.push(light[v], CARD);
    }
    faces.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(places, 3))
    .setAttribute('normal', new Float32BufferAttribute(normals, 3))
    .setAttribute('uv', new Float32BufferAttribute(uvs, 2))
    .setAttribute('look', new Float32BufferAttribute(looks, 2))
    .setIndex(faces);
}

/** Every triangle of the inside shows this part of a twig, turned and moved a little. */
const PATCH = [
  [0.12, 0.35],
  [0.88, 0.35],
  [0.5, 0.92],
] as const;

/**
 * The inside of a crown. Without it one would see through the cards. It has the same leaves on it, only darker,
 * so nobody notices where the cards leave a gap.
 */
export function buildCore(shape: BufferGeometry, kind: number, light: number): BufferGeometry {
  const core = shape.index ? shape.toNonIndexed() : shape;
  const count = core.getAttribute('position').count;
  const uvs = Array.from({ length: count }, (_, i) => {
    const [u, v] = PATCH[(i + Math.floor(i / 9)) % 3] ?? PATCH[0];
    const row = Math.floor(kind / CELLS);
    return [((Math.floor(i / 3) % CELLS) + u) / CELLS, 1 - (row + 1 - v) / CELLS];
  });
  const looks = uvs.flatMap(() => [light, INSIDE]);
  return core
    .setAttribute('uv', new Float32BufferAttribute(uvs.flat(), 2))
    .setAttribute('look', new Float32BufferAttribute(looks, 2))
    .setIndex(Array.from({ length: count }, (_, i) => i));
}

const UP = new Vector3(0, 1, 0);

/** A piece of a trunk or of a branch. */
export function buildWood(
  from: Vector3,
  to: Vector3,
  wide: readonly [from: number, to: number],
  sides: number,
): BufferGeometry {
  const way = to.clone().sub(from);
  const long = way.length();
  const wood = new CylinderGeometry(wide[1], wide[0], long, sides, 1, true);
  wood.translate(0, long / 2, 0);
  wood.applyQuaternion(new Quaternion().setFromUnitVectors(UP, way.divideScalar(long)));
  wood.translate(from.x, from.y, from.z);
  const count = wood.getAttribute('position').count;
  const looks = Array.from({ length: count }, () => [0.75, WOOD]).flat();
  return wood.setAttribute('look', new Float32BufferAttribute(looks, 2));
}

/** Everything of a tree in one shape. */
export function join(parts: BufferGeometry[]): BufferGeometry {
  const tree = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return tree;
}
