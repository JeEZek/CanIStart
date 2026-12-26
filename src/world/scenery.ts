import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  type BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  type InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three/webgpu';
import { closer } from '../core/curves.ts';
import { STEP_SECONDS } from '../core/steps.ts';
import type { Circle, Walker } from '../core/walk.ts';
import { buildBlocks } from '../shared/blocks.ts';
import { DARK_GREY, FIR, GREY, LEAVES, LIGHT_GREY, RED } from '../shared/colours.ts';
import { repeat } from '../shared/many.ts';
import { dice } from './dice.ts';
import { FALL_SECONDS, leanAt } from './fall.ts';
import { fromRobot, sizeAt } from './growth.ts';
import { HILL, HOUSES, heightAt, type Spot } from './map.ts';

const UP = new Vector3(0, 1, 0);
/** A tree in the way of the camera sinks to this part of its height. */
const LOW = 0.12;
const WIDTH = 1.7;
/** A fallen tree lies on its crown: its top touches the ground and its foot hangs a little above it. */
const LYING = 1.62;
const LIFT = 0.5;

function createHouse(): Mesh {
  return buildBlocks([
    { size: [2.6, 1.9, 2.2], at: [0, -0.2, 0], colour: LIGHT_GREY },
    { size: [1.84, 1.84, 2.1], at: [0, 0.78, 0], colour: LIGHT_GREY, turn: [0, 0, Math.PI / 4] },
    { size: [2.15, 0.14, 2.7], at: [-0.74, 2.22, 0], colour: GREY, turn: [0, 0, Math.PI / 4] },
    { size: [2.15, 0.14, 2.7], at: [0.74, 2.22, 0], colour: GREY, turn: [0, 0, -Math.PI / 4] },
    { size: [0.6, 1.1, 0.1], at: [-0.5, 0, 1.12], colour: DARK_GREY },
    { size: [0.6, 0.55, 0.1], at: [0.55, 0.7, 1.12], colour: DARK_GREY },
  ]);
}

function createTower(): Mesh {
  return buildBlocks([
    { size: [1.7, 1.8, 1.7], at: [0, -0.3, 0], colour: LIGHT_GREY },
    { size: [1.45, 1.6, 1.45], at: [0, 1.5, 0], colour: RED },
    { size: [1.25, 1.6, 1.25], at: [0, 3.1, 0], colour: LIGHT_GREY },
    { size: [1.6, 0.2, 1.6], at: [0, 4.7, 0], colour: DARK_GREY },
    { size: [0.9, 0.9, 0.9], at: [0, 4.9, 0], colour: LIGHT_GREY },
    { size: [1.2, 0.35, 1.2], at: [0, 5.8, 0], colour: RED },
  ]);
}

/** One kind of tree: a trunk with this crown on it. */
function createTree(crown: readonly BufferGeometry[], colour: number): Mesh {
  const trunk = new CylinderGeometry(0.11, 0.16, 1.1, 5).translate(0, 0.45, 0);
  const material = new MeshStandardMaterial({ color: colour, flatShading: true });
  const parts = [trunk, ...crown].map((part) => (part.index ? part.toNonIndexed() : part));
  return new Mesh(mergeGeometries(parts), material);
}

const createFir = () =>
  createTree(
    [
      new ConeGeometry(1, 1.7, 6).translate(0, 1.5, 0),
      new ConeGeometry(0.72, 1.5, 6).translate(0, 2.5, 0),
    ],
    FIR,
  );

const createLeafTree = () =>
  createTree(
    [
      new IcosahedronGeometry(0.95).translate(0, 1.9, 0),
      new IcosahedronGeometry(0.65).translate(0.55, 1.5, 0.2),
    ],
    LEAVES,
  );

interface Scenery {
  readonly view: Group;
  grow(grown: number): void;
  /** One step: lowers the trees between the camera and the visitor, so that he is always seen. */
  clear(eye: Vector3, person: Walker): void;
  /** One step: a new `push` fells all trees away from it, then they stand up again. */
  fall(push: Push | null): void;
}

type Push = Pick<Spot, 'x' | 'z'>;

interface Standing {
  readonly at: Vector3;
  readonly turn: Quaternion;
  readonly size: number;
  readonly distance: number;
  height: number;
  /** From 0, it stands, to 1, it lies. It turns around this axis at its foot. */
  lean: number;
  readonly axis: Vector3;
}

/** Everything on the land that only stands there: houses, the tower and the forest. */
export function createScenery(plantedTrees: readonly Circle[]): Scenery {
  const stand = ({ x, z, turn }: Spot, size: number): Standing => ({
    at: new Vector3(x, heightAt(x, z), z),
    turn: new Quaternion().setFromAxisAngle(UP, turn),
    size,
    distance: fromRobot(x, z),
    height: 1,
    lean: 0,
    axis: new Vector3(),
  });
  const roll = dice(5);
  const plant = ({ x, z }: Circle) => stand({ x, z, turn: roll() * 6 }, 0.85 + roll() * 0.5);
  const isFir = plantedTrees.map(() => roll() < 0.6);
  const firs = plantedTrees.filter((_, i) => isFir[i]).map(plant);
  const leafTrees = plantedTrees.filter((_, i) => !isFir[i]).map(plant);
  const houses = HOUSES.map((spot) => stand(spot, 1));
  const kindOf = (all: readonly Standing[], one: Mesh) => ({ all, mesh: repeat(one, all.length) });
  const forest = [kindOf(firs, createFir()), kindOf(leafTrees, createLeafTree())];
  const kinds = [
    ...forest,
    kindOf(houses, createHouse()),
    kindOf([stand({ ...HILL, turn: 0.3 }, 1)], createTower()),
  ];
  const view = new Group();
  view.add(...kinds.map(({ mesh }) => mesh));

  const place = new Matrix4();
  const scale = new Vector3();
  const foot = new Vector3();
  const turned = new Quaternion();
  const show = (
    mesh: InstancedMesh,
    i: number,
    { at, turn, size, height, lean, axis }: Standing,
    share: number,
  ) => {
    const now = size * share;
    // Whatever lies hides nobody, so a lowered tree gets its full height while it falls.
    const high = now * (height + (1 - height) * lean);
    foot.copy(at).y += lean * LIFT * now;
    turned.setFromAxisAngle(axis, lean * LYING).multiply(turn);
    mesh.setMatrixAt(i, place.compose(foot, turned, scale.set(now, high, now)));
    mesh.instanceMatrix.needsUpdate = true;
  };
  let before = -1;
  let pushed: Push | null = null;
  let wasPushed = false;
  let steps = 0;
  return {
    view,
    grow(grown) {
      if (grown === before) return;
      before = grown;
      for (const { all, mesh } of kinds)
        all.forEach((one, i) => {
          show(mesh, i, one, sizeAt(grown, one.distance));
        });
    },
    clear(eye, person) {
      const toEyeX = eye.x - person.x;
      const toEyeZ = eye.z - person.z;
      const long = Math.hypot(toEyeX, toEyeZ) || 1;
      for (const { all, mesh } of forest)
        all.forEach((tree, i) => {
          const x = tree.at.x - person.x;
          const z = tree.at.z - person.z;
          const part = (x * toEyeX + z * toEyeZ) / long ** 2;
          const aside = Math.abs(x * toEyeZ - z * toEyeX) / long;
          const isInTheWay = part > -0.14 && part < 1.15 && aside < WIDTH;
          const height = closer(tree.height, isInTheWay ? LOW : 1);
          if (Math.abs(height - tree.height) < 0.002) return;
          tree.height = height;
          show(mesh, i, tree, 1);
        });
    },
    fall(push) {
      if (push && !wasPushed) {
        pushed = push;
        steps = 0;
      }
      wasPushed = push !== null;
      if (!pushed) return;
      const { x, z } = pushed;
      const seconds = steps++ * STEP_SECONDS;
      for (const { all, mesh } of forest)
        all.forEach((tree, i) => {
          const away = Math.hypot(tree.at.x - x, tree.at.z - z) || 1;
          tree.axis.set((tree.at.z - z) / away, 0, (x - tree.at.x) / away);
          tree.lean = leanAt(away, seconds);
          show(mesh, i, tree, 1);
        });
      if (seconds >= FALL_SECONDS) pushed = null;
    },
  };
}
