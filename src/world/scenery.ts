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
import { FIR, LEAVES } from '../shared/colours.ts';
import { repeat } from '../shared/many.ts';
import { dice } from './dice.ts';
import { heightAt } from './map.ts';

const UP = new Vector3(0, 1, 0);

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

/** All the trees of the forest. */
export function createScenery(plantedTrees: readonly Circle[]): Group {
  const roll = dice(5);
  const plant = ({ x, z }: Circle): Standing => ({
    at: new Vector3(x, heightAt(x, z), z),
    turn: new Quaternion().setFromAxisAngle(UP, roll() * 6),
    size: 0.85 + roll() * 0.5,
  });
  const isFir = plantedTrees.map(() => roll() < 0.6);
  const firs = plantedTrees.filter((_, i) => isFir[i]).map(plant);
  const leafTrees = plantedTrees.filter((_, i) => !isFir[i]).map(plant);
  const kindOf = (all: readonly Standing[], one: Mesh) => ({ all, mesh: repeat(one, all.length) });
  const kinds = [kindOf(firs, createFir()), kindOf(leafTrees, createLeafTree())];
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
