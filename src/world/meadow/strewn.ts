import { Color, Group, Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { dice } from '../dice.ts';
import { groundAt, HALF, HOUSES, type Point } from '../map.ts';
import { PATHS, ROADS } from '../roads.ts';
import { SQUARE_EDGE } from '../square.ts';
import type { Wave } from '../wave.ts';
import { createHeap, type Piece } from './heap.ts';
import { createFlower, createLeaf, createPebble } from './shapes.ts';
import type { Eye } from './sight.ts';
import { type Soil, soilAt } from './soil.ts';

const STONES = { all: 13000, most: 1500, sight: 18, small: 0.024, large: 0.06, sunk: 0.35 };
const ROCKS = { all: 1100, most: 260, sight: 27, small: 0.055, large: 0.13, sunk: 0.4 };
/** Most stones lie at the edge of a road: so far inside and outside of it. */
const AT_EDGE = { share: 0.84, inside: 0.1, outside: 0.2 };
/** So far beside the edge there has to be a meadow. If it is a road again, two of them meet here. */
const BESIDE = 0.55;
const LEAVES = { all: 24000, most: 2900, sight: 36, size: 0.13, high: 0.21 };
const FLOWERS = { spots: 420, inASpot: 9, most: 900, sight: 36, wide: 0.6, high: 0.2, size: 0.19 };
/** Around every house somebody has planted some more, between these distances from its middle. */
const GARDEN = { spots: 5, from: 1.9, to: 3.2 };
/** On a slow computer they are only shown on this part of the way. */
const PLAIN = 0.6;
const GREYS = [0xa59c90, 0x8d877f, 0xbdb09c, 0xc9b594, 0x787570];
const AUTUMN = [0xd98a1f, 0xc4541d, 0xe8b03a, 0xa8381c, 0xb9772c];
const PETALS = [0xe8431f, 0xf2b52e, 0xfff6e6, 0xd35f9a, 0xe8431f, 0xfff6e6];

interface Strewn {
  readonly view: Group;
  /** Shows only what lies near the camera, and less of it on a slow computer. */
  lay(eye: Eye, isPlain: boolean): void;
}

const roll = dice(41);
const pick = (colours: readonly number[]) =>
  new Color(colours[Math.floor(roll() * colours.length)]).multiplyScalar(0.8 + roll() * 0.4);
const turned = (wild: number) =>
  new Quaternion()
    .setFromAxisAngle(new Vector3(roll() - 0.5, 0, roll() - 0.5).normalize(), roll() * wild)
    .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), roll() * 7));

function lay(at: Vector3, wild: number, size: Vector3, colour: Color): Piece {
  return { at, place: new Matrix4().compose(at, turned(wild), size), colour };
}

const cut = (points: readonly Point[], wide: number) =>
  points.slice(1).map((to, i) => ({ from: points[i] ?? to, to, wide }));
/** Every piece of a road and of the edge of the square, which has no other side. */
const PIECES = [
  ...[...Object.values(ROADS), ...PATHS].flatMap(({ wide, points }) => cut(points, wide)),
  ...cut([...SQUARE_EDGE, ...SQUARE_EDGE.slice(0, 1)], 0),
];

/** Little stones. Feet have pushed most of them to the edges of the roads. */
function strewStones({ road, paved }: Soil, { all, small, large, sunk }: typeof STONES): Piece[] {
  return Array.from({ length: all }, () => {
    const piece = PIECES[Math.floor(roll() * PIECES.length)];
    if (!piece) throw new Error('There are no roads.');
    const { from, to, wide } = piece;
    const long = Math.hypot(to.x - from.x, to.z - from.z);
    const aside = new Vector3((from.z - to.z) / long, 0, (to.x - from.x) / long);
    const side = roll() < 0.5 ? -1 : 1;
    const isAtEdge = roll() < AT_EDGE.share;
    const spread = roll() * (AT_EDGE.inside + AT_EDGE.outside) - AT_EDGE.inside;
    const out = side * (isAtEdge ? wide + spread : wide * roll());
    const part = roll();
    const middle = new Vector3(from.x, 0, from.z).lerp(new Vector3(to.x, 0, to.z), part);
    const at = middle.clone().addScaledVector(aside, out);
    const beside = middle.addScaledVector(aside, side * (wide + BESIDE));
    const isJunction = soilAt(road, beside.x, beside.z) > 0.5;
    const isInTheWay = isAtEdge ? isJunction : soilAt(paved, at.x, at.z) > roll();
    const size = small + (large - small) * roll() ** 3;
    at.y = groundAt(at.x, at.z) + size * sunk;
    const scale = new Vector3(0.8 + roll() * 0.5, 0.5 + roll() * 0.3, 0.8 + roll() * 0.5);
    const stone = lay(at, 0.5, scale.multiplyScalar(size), pick(GREYS));
    return isInTheWay ? [] : [stone];
  }).flat();
}

/** Fallen leaves on the tips of the grass and on the roads. */
function strewLeaves({ road, bare }: Soil): Piece[] {
  return Array.from({ length: LEAVES.all }, () => {
    const at = new Vector3((roll() - 0.5) * 2 * HALF, 0, (roll() - 0.5) * 2 * HALF);
    const isOnRoad = soilAt(road, at.x, at.z) > 0.5;
    at.y = groundAt(at.x, at.z) + (isOnRoad ? 0.02 : LEAVES.high * (0.55 + roll() * 0.45));
    const size = LEAVES.size * (0.7 + roll() * 0.6);
    return lay(at, isOnRoad ? 0.35 : 0.9, new Vector3(size, size, size), pick(AUTUMN));
  }).filter(({ at }) => at.y > 0.2 && !soilAt(bare, at.x, at.z));
}

/** Where a group of flowers grows: anywhere in the meadows, and more of them at the houses. */
function flowerSpots(): Point[] {
  const wild = Array.from({ length: FLOWERS.spots }, () => ({
    x: (roll() - 0.5) * 2 * (HALF - 2),
    z: (roll() - 0.5) * 2 * (HALF - 2),
  }));
  const planted = HOUSES.flatMap(({ x, z }) =>
    Array.from({ length: GARDEN.spots }, () => {
      const angle = roll() * Math.PI * 2;
      const away = GARDEN.from + roll() * (GARDEN.to - GARDEN.from);
      return { x: x + Math.sin(angle) * away, z: z + Math.cos(angle) * away };
    }),
  );
  return [...wild, ...planted];
}

function plantFlowers({ grass }: Soil): Piece[] {
  return flowerSpots()
    .flatMap(({ x, z }) => {
      const petals = [PETALS[Math.floor(roll() * PETALS.length)] ?? 0xffffff];
      return Array.from({ length: FLOWERS.inASpot }, () => {
        const at = new Vector3(
          x + (roll() - 0.5) * 2 * FLOWERS.wide,
          0,
          z + (roll() - 0.5) * FLOWERS.wide,
        );
        at.y = groundAt(at.x, at.z) + FLOWERS.high * (0.8 + roll() * 0.5);
        const size = FLOWERS.size * (0.7 + roll() * 0.5);
        return lay(at, 0.5, new Vector3(size, size, size), pick(petals));
      });
    })
    .filter(({ at }) => soilAt(grass, at.x, at.z) > 0.95);
}

/** What lies and grows between the blades: stones, fallen leaves and flowers. */
export function createStrewn(soil: Soil, wave: Wave): Strewn {
  const heaps = [
    createHeap(createPebble(0), strewStones(soil, STONES), STONES, wave),
    createHeap(createPebble(1), strewStones(soil, ROCKS), ROCKS, wave),
    createHeap(createLeaf(), strewLeaves(soil), LEAVES, wave),
    createHeap(createFlower(), plantFlowers(soil), FLOWERS, wave),
  ];
  return {
    view: new Group().add(...heaps.map(({ view }) => view)),
    lay(eye, isPlain) {
      for (const heap of heaps) heap.lay(eye, isPlain ? PLAIN : 1);
    },
  };
}
