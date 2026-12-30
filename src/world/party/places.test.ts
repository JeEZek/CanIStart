import { expect, test } from 'vitest';
import type { Land } from '../../core/walk.ts';
import { freePlaces } from './places.ts';

const HIM = { x: 3, z: -7 };
const land = (rest: Partial<Land>): Land => ({ heightAt: () => 0, obstacles: [], ...rest });

test('in a meadow there is room for everybody, and nobody hides him from the camera', () => {
  const places = freePlaces(HIM, land({}));
  expect(places.length).toBeGreaterThanOrEqual(9);
  for (const [i, { x, z }] of places.entries()) {
    expect(Math.hypot(x, z)).toBeGreaterThan(1);
    expect(z > 0 && Math.abs(x) < 1).toBe(false);
    for (const other of places.slice(i + 1))
      expect(Math.hypot(x - other.x, z - other.z)).toBeGreaterThan(0.7);
  }
});

test('nobody stands in a tree, on a roof or in the air', () => {
  const tree = { x: HIM.x, z: HIM.z - 1.5, radius: 0.5 };
  const places = freePlaces(HIM, land({ obstacles: [tree] }));
  for (const { x, z } of places)
    expect(Math.hypot(HIM.x + x - tree.x, HIM.z + z - tree.z)).toBeGreaterThan(0.8);
  // To his right there is a wall.
  const beside = freePlaces(HIM, land({ heightAt: (x) => (x > HIM.x + 1 ? 3 : 0) }));
  expect(beside.length).toBeGreaterThan(3);
  expect(beside.every(({ x }) => x <= 1)).toBe(true);
  // He stands on a pole, and nobody else can.
  expect(
    freePlaces(HIM, land({ heightAt: (x, z) => (Math.hypot(x - 3, z + 7) < 1 ? 4 : 0) })),
  ).toEqual([]);
});
