import { Color, Group, Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { dice } from '../dice.ts';
import { groundAt, HALF } from '../map.ts';
import { TRAIL_POINTS } from '../trail.ts';
import type { Wave } from '../wave.ts';
import { createHeap, type Piece } from './heap.ts';
import { createFlower, createLeaf, createPebble } from './shapes.ts';
import type { Eye } from './sight.ts';
import { type Soil, soilAt } from './soil.ts';

const STONES = {
  all: 7600,
  most: 1400,
  sight: 17,
  aside: 0.8,
  small: 0.024,
  large: 0.06,
  sunk: 0.35,
};
const ROCKS = { all: 640, most: 220, sight: 26, aside: 0.84, small: 0.055, large: 0.13, sunk: 0.4 };
const LEAVES = { all: 24000, most: 1700, sight: 26, size: 0.13, high: 0.21 };
const FLOWERS = { spots: 170, inASpot: 9, most: 300, sight: 26, wide: 0.6, high: 0.2, size: 0.19 };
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

/** Little stones. Feet have pushed most of them to the edges of the trail. */
function strewStones({ all, aside, small, large, sunk }: typeof STONES): Piece[] {
  return Array.from({ length: all }, () => {
    const i = 1 + Math.floor(roll() * (TRAIL_POINTS.length - 2));
    const [before, here, after] = [TRAIL_POINTS[i - 1], TRAIL_POINTS[i], TRAIL_POINTS[i + 1]];
    if (!before || !here || !after) throw new Error('The trail is too short.');
    const along = after.clone().sub(before).normalize();
    const isAtEdge = roll() < 0.84;
    const out = aside * (isAtEdge ? 0.86 + 0.34 * roll() : 0.86 * roll()) * (roll() < 0.5 ? -1 : 1);
    const at = here.clone().addScaledVector(along, (roll() - 0.5) * 0.6);
    at.x -= along.z * out;
    at.z += along.x * out;
    const size = small + (large - small) * roll() ** 3;
    at.y = groundAt(at.x, at.z) + size * sunk;
    const scale = new Vector3(0.8 + roll() * 0.5, 0.5 + roll() * 0.3, 0.8 + roll() * 0.5);
    return lay(at, 0.5, scale.multiplyScalar(size), pick(GREYS));
  });
}

/** Fallen leaves on the tips of the grass and on the trail. */
function strewLeaves({ trail, bare }: Soil): Piece[] {
  return Array.from({ length: LEAVES.all }, () => {
    const at = new Vector3((roll() - 0.5) * 2 * HALF, 0, (roll() - 0.5) * 2 * HALF);
    const isOnTrail = soilAt(trail, at.x, at.z) > 0.5;
    at.y = groundAt(at.x, at.z) + (isOnTrail ? 0.02 : LEAVES.high * (0.55 + roll() * 0.45));
    const size = LEAVES.size * (0.7 + roll() * 0.6);
    return lay(at, isOnTrail ? 0.35 : 0.9, new Vector3(size, size, size), pick(AUTUMN));
  }).filter(({ at }) => at.y > 0.2 && !soilAt(bare, at.x, at.z));
}

function plantFlowers({ grass }: Soil): Piece[] {
  return Array.from({ length: FLOWERS.spots }, () => {
    const x = (roll() - 0.5) * 2 * (HALF - 2);
    const z = (roll() - 0.5) * 2 * (HALF - 2);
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
    .flat()
    .filter(({ at }) => soilAt(grass, at.x, at.z) > 0.95);
}

/** What lies and grows between the blades: stones, fallen leaves and flowers. */
export function createStrewn(soil: Soil, wave: Wave): Strewn {
  const heaps = [
    createHeap(createPebble(0), strewStones(STONES), STONES, wave),
    createHeap(createPebble(1), strewStones(ROCKS), ROCKS, wave),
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
