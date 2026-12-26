import { positionLocal, vec3 } from 'three/tsl';
import {
  type BufferGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardNodeMaterial,
  Quaternion,
  Vector3,
} from 'three/webgpu';
import { dice } from '../dice.ts';
import { groundAt, HALF } from '../map.ts';
import { fromTrail, TRAIL_POINTS } from '../trail.ts';
import type { Wave } from '../wave.ts';
import { createPebble, star } from './shapes.ts';
import type { Eye } from './tiles.ts';

const SIGHT = 26;
/** Closer than this the ground is under the picture. */
const UNDER = 4;
/** So deep everything lies under the white floor before the wave brings it up. */
const HIDDEN = 4;
const STONES = { all: 5200, most: 760, aside: 0.8, small: 0.024, large: 0.1, sunk: 0.3 };
const LEAVES = { all: 8200, most: 900, size: 0.1, high: 0.2 };
const FLOWERS = { spots: 110, inASpot: 9, most: 260, wide: 0.32, high: 0.2, size: 0.085 };
const GREYS = [0xa59c90, 0x8d877f, 0xbdb09c, 0xc9b594, 0x787570];
const AUTUMN = [0xd98a1f, 0xc4541d, 0xe8b03a, 0xa8381c, 0xb9772c];
const PETALS = [0xe2542b, 0xf2c12e, 0xfbf3e2, 0xc86a9a];

interface Strewn {
  readonly view: Group;
  /** Shows only what lies near the camera. */
  lay(eye: Eye): void;
}

interface Piece {
  readonly at: Vector3;
  readonly place: Matrix4;
  readonly colour: Color;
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

/** Little stones, most of them at the edges of the trail. */
function strewStones(): Piece[] {
  return Array.from({ length: STONES.all }, () => {
    const { x, z } = TRAIL_POINTS[Math.floor(roll() * TRAIL_POINTS.length)] ?? { x: 0, z: 0 };
    const angle = roll() * 7;
    // Feet push them to the edges.
    const out = STONES.aside * (1.12 - 0.75 * roll() ** 2.2);
    const size = STONES.small + (STONES.large - STONES.small) * roll() ** 4;
    const at = new Vector3(x + Math.cos(angle) * out, 0, z + Math.sin(angle) * out);
    at.y = groundAt(at.x, at.z) - 0.05 + size * STONES.sunk;
    const scale = new Vector3(0.8 + roll() * 0.5, 0.5 + roll() * 0.3, 0.8 + roll() * 0.5);
    return lay(at, 0.5, scale.multiplyScalar(size), pick(GREYS));
  });
}

/** Fallen leaves on the tips of the grass and on the trail. */
function strewLeaves(): Piece[] {
  return Array.from({ length: LEAVES.all }, () => {
    const at = new Vector3((roll() - 0.5) * 2 * HALF, 0, (roll() - 0.5) * 2 * HALF);
    const isOnTrail = fromTrail(at.x, at.z) < STONES.aside;
    at.y = groundAt(at.x, at.z) + (isOnTrail ? -0.03 : LEAVES.high * (0.4 + roll() * 0.6));
    const size = LEAVES.size * (0.7 + roll() * 0.6);
    return lay(at, isOnTrail ? 0.35 : 0.9, new Vector3(size, size, size), pick(AUTUMN));
  }).filter(({ at }) => at.y > 0.2);
}

function plantFlowers(): Piece[] {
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
    .filter(({ at }) => at.y > 0.6 && fromTrail(at.x, at.z) > 1);
}

/** Shows the pieces that are near, all of them in one draw call. */
function createHeap(shape: BufferGeometry, pieces: readonly Piece[], most: number, wave: Wave) {
  const material = new MeshStandardNodeMaterial({ roughness: 0.85, side: DoubleSide });
  const sinks = wave.thereAt(positionLocal.xz).oneMinus().mul(HIDDEN);
  material.positionNode = positionLocal.sub(vec3(0, sinks, 0));
  const view = new InstancedMesh(shape, material, most);
  view.receiveShadow = true;
  view.frustumCulled = false;
  return {
    view,
    lay({ x, y, z, wide }: Eye) {
      let count = 0;
      for (const { at, place, colour } of pieces) {
        const away = z - at.z;
        if (count === most || y > SIGHT) break;
        if (away < UNDER || away > SIGHT || Math.abs(at.x - x) > away * wide + 1) continue;
        view.setMatrixAt(count, place);
        view.setColorAt(count++, colour);
      }
      view.count = count;
      view.visible = count > 0;
      view.instanceMatrix.needsUpdate = true;
      if (view.instanceColor) view.instanceColor.needsUpdate = true;
    },
  };
}

/** What lies and grows between the blades: stones, fallen leaves and flowers. */
export function createStrewn(wave: Wave): Strewn {
  const heaps = [
    createHeap(createPebble(), strewStones(), STONES.most, wave),
    createHeap(star(3, 0.62, 0.06), strewLeaves(), LEAVES.most, wave),
    createHeap(star(5, 0.4, 0.14), plantFlowers(), FLOWERS.most, wave),
  ];
  return {
    view: new Group().add(...heaps.map(({ view }) => view)),
    lay(eye) {
      for (const heap of heaps) heap.lay(eye);
    },
  };
}
