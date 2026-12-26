import { normalWorldGeometry, positionLocal, vec3 } from 'three/tsl';
import {
  type BufferGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three/webgpu';
import { dice } from '../dice.ts';
import { groundAt, HALF } from '../map.ts';
import { fromTrail, TRAIL_POINTS } from '../trail.ts';
import type { Wave } from '../wave.ts';
import { createMatte } from './matte.ts';
import { createFlower, createLeaf, createPebble } from './shapes.ts';
import { type Eye, sideAt } from './sight.ts';

/** Closer than this the ground is under the picture. */
const UNDER = 4;
/** A piece at the border of the picture still counts. */
const BORDER = 0.3;
/** So deep everything lies under the white floor before the wave brings it up. */
const HIDDEN = 4;
const STONES = {
  all: 7600,
  most: 700,
  sight: 17,
  aside: 0.8,
  small: 0.024,
  large: 0.06,
  sunk: 0.35,
};
const ROCKS = { all: 640, most: 110, sight: 26, aside: 0.84, small: 0.055, large: 0.13, sunk: 0.4 };
const LEAVES = { all: 24000, most: 1700, sight: 26, size: 0.13, high: 0.21 };
const FLOWERS = { spots: 170, inASpot: 9, most: 330, sight: 26, wide: 0.6, high: 0.2, size: 0.19 };
const GREYS = [0xa59c90, 0x8d877f, 0xbdb09c, 0xc9b594, 0x787570];
const AUTUMN = [0xd98a1f, 0xc4541d, 0xe8b03a, 0xa8381c, 0xb9772c];
const PETALS = [0xe8431f, 0xf2b52e, 0xfff6e6, 0xd35f9a, 0xe8431f, 0xfff6e6];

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
function strewLeaves(): Piece[] {
  return Array.from({ length: LEAVES.all }, () => {
    const at = new Vector3((roll() - 0.5) * 2 * HALF, 0, (roll() - 0.5) * 2 * HALF);
    const isOnTrail = fromTrail(at.x, at.z) < STONES.aside;
    at.y = groundAt(at.x, at.z) + (isOnTrail ? 0.02 : LEAVES.high * (0.55 + roll() * 0.45));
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

interface Limits {
  /** Never more are in the picture. */
  readonly most: number;
  /** Farther away they are too small. */
  readonly sight: number;
}

/** Shows the pieces that are near, all of them in one draw call. */
function createHeap(shape: BufferGeometry, pieces: readonly Piece[], limits: Limits, wave: Wave) {
  const material = createMatte(
    { normal: normalWorldGeometry },
    { side: DoubleSide, vertexColors: shape.hasAttribute('color') },
  );
  const sinks = wave.thereAt(positionLocal.xz).oneMinus().mul(HIDDEN);
  material.positionNode = positionLocal.sub(vec3(0, sinks, 0));
  const { most, sight } = limits;
  const view = new InstancedMesh(shape, material, most);
  view.receiveShadow = true;
  view.frustumCulled = false;
  return {
    view,
    lay(eye: Eye) {
      const { x, y, z } = eye;
      let count = 0;
      for (const { at, place, colour } of pieces) {
        const away = z - at.z;
        if (count === most || y > sight) break;
        if (away < UNDER || away > sight || Math.abs(at.x - x) > sideAt(eye, away) + BORDER)
          continue;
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
    createHeap(createPebble(0), strewStones(STONES), STONES, wave),
    createHeap(createPebble(1), strewStones(ROCKS), ROCKS, wave),
    createHeap(createLeaf(), strewLeaves(), LEAVES, wave),
    createHeap(createFlower(), plantFlowers(), FLOWERS, wave),
  ];
  return {
    view: new Group().add(...heaps.map(({ view }) => view)),
    lay(eye) {
      for (const heap of heaps) heap.lay(eye);
    },
  };
}
