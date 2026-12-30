import { Color, Quaternion, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { createPose, pose, type Tree } from './tree.ts';

const createTree = (lean: number): Tree => ({
  at: new Vector3(1, 0, 4),
  turn: 0,
  turned: new Quaternion(),
  size: 1.2,
  wide: 1,
  colour: new Color(),
  start: { at: 0, heavy: 0, side: 1 },
  share: 1,
  tall: 1,
  lean,
  axis: new Vector3(0, 0, 1),
});

test.each([0, 0.5, 1])('a tree has its full size, lean %s', (lean) => {
  const { up } = pose(createTree(lean), 0, 0, createPose());
  expect(up.length()).toBeCloseTo(1.2);
});

test('the wind bends a tree that stands, but not one that lies', () => {
  expect(pose(createTree(0), 0.1, 0, createPose()).bowX).toBeGreaterThan(0);
  expect(pose(createTree(1), 0.1, 0, createPose()).bowX).toBe(0);
});
