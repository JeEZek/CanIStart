import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  type BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three/webgpu';
import type { Circle } from '../core/walk.ts';
import { buildBlocks } from '../shared/blocks.ts';
import { DARK_GREY, FIR, GREY, LEAVES, LIGHT_GREY, RED } from '../shared/colours.ts';
import { repeat } from '../shared/many.ts';
import { dice } from './dice.ts';
import { HILL, HOUSES, heightAt, type Spot } from './map.ts';

const UP = new Vector3(0, 1, 0);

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

interface Standing {
  readonly at: Vector3;
  readonly turn: Quaternion;
  readonly size: number;
}

/** Everything on the land that only stands there: houses, the tower and the forest. */
export function createScenery(plantedTrees: readonly Circle[]): Group {
  const stand = ({ x, z, turn }: Spot, size: number): Standing => ({
    at: new Vector3(x, heightAt(x, z), z),
    turn: new Quaternion().setFromAxisAngle(UP, turn),
    size,
  });
  const roll = dice(5);
  const plant = ({ x, z }: Circle) => stand({ x, z, turn: roll() * 6 }, 0.85 + roll() * 0.5);
  const isFir = plantedTrees.map(() => roll() < 0.6);
  const firs = plantedTrees.filter((_, i) => isFir[i]).map(plant);
  const leafTrees = plantedTrees.filter((_, i) => !isFir[i]).map(plant);
  const houses = HOUSES.map((spot) => stand(spot, 1));
  const kindOf = (all: readonly Standing[], one: Mesh) => ({ all, mesh: repeat(one, all.length) });
  const kinds = [
    kindOf(firs, createFir()),
    kindOf(leafTrees, createLeafTree()),
    kindOf(houses, createHouse()),
    kindOf([stand({ ...HILL, turn: 0.3 }, 1)], createTower()),
  ];
  const view = new Group();
  view.add(...kinds.map(({ mesh }) => mesh));

  const place = new Matrix4();
  const scale = new Vector3();
  for (const { all, mesh } of kinds)
    all.forEach(({ at, turn, size }, i) => {
      mesh.setMatrixAt(i, place.compose(at, turn, scale.setScalar(size)));
    });
  return view;
}
