import { Color, Quaternion, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { createPose, duck, pose, type Tree } from './tree.ts';

const EYE = { x: 0, z: 9 };
const PERSON = { x: 0, z: 0 };

const treeAt = (x: number, z: number): Tree => ({
  at: new Vector3(x, 0, z),
  turn: 0,
  turned: new Quaternion(),
  size: 1,
  wide: 1,
  colour: new Color(),
  distance: 0,
  share: 1,
  lean: 0,
  axis: new Vector3(0, 0, 1),
  duck: 0,
});

function duckFor(tree: Tree, steps: number): Tree {
  for (let i = 0; i < steps; i++) duck(tree, EYE, PERSON);
  return tree;
}
const heightOf = (tree: Tree) =>
  new Vector3().setFromMatrixScale(pose(tree, 0, 0, createPose()).place).y;

test.each([-1, 1])('a tree in the way gets small and stays straight, side %s', (side) => {
  const tree = duckFor(treeAt(side, 4), 60);
  expect(heightOf(tree)).toBeLessThan(0.3);
  const { up } = pose(tree, 0, 0, createPose());
  expect(up.x).toBeCloseTo(0);
  expect(up.z).toBeCloseTo(0);
});

test.each([
  ['beside him', 3, 1],
  ['behind him', 0, -4],
  ['behind the camera', 0, 12],
])('a tree %s stays as it is', (_, x, z) => {
  const tree = duckFor(treeAt(x, z), 60);
  expect(heightOf(tree)).toBe(1);
  expect(pose(tree, 0, 0, createPose())).toMatchObject({ bowX: 0, bowZ: 0 });
});

test('a tree that lies hides nobody, so it has its full size', () => {
  const tree = duckFor(treeAt(1, 4), 60);
  tree.lean = 1;
  expect(heightOf(tree)).toBeCloseTo(1);
});
