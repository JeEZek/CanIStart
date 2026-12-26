import { positionLocal, vec3 } from 'three/tsl';
import {
  type BufferGeometry,
  Color,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  MeshStandardNodeMaterial,
  Quaternion,
  Vector3,
} from 'three/webgpu';
import { dice } from '../dice.ts';
import { groundAt } from '../map.ts';
import { TRAIL_POINTS } from '../trail.ts';
import type { Wave } from '../wave.ts';
import { createPebble } from './shapes.ts';
import type { Eye } from './tiles.ts';

const SIGHT = 26;
/** Closer than this the ground is under the picture. */
const UNDER = 4;
/** So deep everything lies under the white floor before the wave brings it up. */
const HIDDEN = 4;
const STONES = { all: 5200, most: 760, aside: 0.8, small: 0.024, large: 0.1, sunk: 0.3 };
const GREYS = [0xa59c90, 0x8d877f, 0xbdb09c, 0xc9b594, 0x787570];

interface Strewn {
  readonly view: InstancedMesh;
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

/** What lies between the blades: little stones. */
export const createStrewn = (wave: Wave): Strewn =>
  createHeap(createPebble(), strewStones(), STONES.most, wave);
