import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Quaternion,
  Vector3,
} from 'three/webgpu';
import { CELLS, FULL } from './picture.ts';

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
 * `look` says how much light comes to a corner and whether it is wood. The camera never turns around, so the cards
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
      looks.push(light[v], 0);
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

/** The inside of a crown. Without it one would see the sky between the cards. */
export function buildCore(
  shape: BufferGeometry,
  cell: keyof typeof FULL,
  light: number,
): BufferGeometry {
  const count = shape.getAttribute('position').count;
  const [u, v] = FULL[cell];
  const uv = [u / CELLS, 1 - (Math.floor(cell / CELLS) + 1 - v) / CELLS];
  const repeated = (values: readonly number[]) =>
    new Float32BufferAttribute(Array.from({ length: count }, () => values).flat(), values.length);
  shape.setAttribute('uv', repeated(uv)).setAttribute('look', repeated([light, 0]));
  return shape.index ? shape : shape.setIndex(Array.from({ length: count }, (_, i) => i));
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
  const looks = Array.from({ length: count }, () => [0.75, 1]).flat();
  return wood.setAttribute('look', new Float32BufferAttribute(looks, 2));
}

/** How a tree is built. The fewer cards it has, the more one sees of the inside of its crown. */
export interface Detail {
  readonly cards: number;
  readonly branches: number;
  readonly core: { readonly size: number; readonly light: number };
}

/** For trees close to the camera. */
export const FINE: Detail = { cards: 300, branches: 9, core: { size: 0.55, light: 0.75 } };
/** For trees farther away. */
export const ROUGH: Detail = { cards: 64, branches: 0, core: { size: 0.7, light: 0.7 } };
/** For the flight over the whole forest. */
export const TINY: Detail = { cards: 36, branches: 0, core: { size: 0.78, light: 0.9 } };

/** Everything of a tree in one shape. */
export function join(parts: BufferGeometry[]): BufferGeometry {
  const tree = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return tree;
}
