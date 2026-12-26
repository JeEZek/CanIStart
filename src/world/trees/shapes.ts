import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  type BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
} from 'three/webgpu';
import { FIR, LEAVES } from '../../shared/colours.ts';

/** One kind of tree: a trunk with this crown on it. */
function createTree(crown: readonly BufferGeometry[], colour: number): Mesh {
  const trunk = new CylinderGeometry(0.11, 0.16, 1.1, 5).translate(0, 0.45, 0);
  const material = new MeshStandardMaterial({ color: colour, flatShading: true });
  const parts = [trunk, ...crown].map((part) => (part.index ? part.toNonIndexed() : part));
  return new Mesh(mergeGeometries(parts), material);
}

export const createFir = (): Mesh =>
  createTree(
    [
      new ConeGeometry(1, 1.7, 6).translate(0, 1.5, 0),
      new ConeGeometry(0.72, 1.5, 6).translate(0, 2.5, 0),
    ],
    FIR,
  );

export const createLeafTree = (): Mesh =>
  createTree(
    [
      new IcosahedronGeometry(0.95).translate(0, 1.9, 0),
      new IcosahedronGeometry(0.65).translate(0.55, 1.5, 0.2),
    ],
    LEAVES,
  );
