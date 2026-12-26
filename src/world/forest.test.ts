import { expect, test } from 'vitest';
import { plantForest } from './forest.ts';
import { HALF, heightAt } from './map.ts';
import { fromTrail } from './trail.ts';

/** Any two places will do, they need not be those of real things. */
const clearings = [
  { x: -1, z: -14, radius: 5 },
  { x: 2, z: 26, radius: 6 },
];
const forest = plantForest(clearings);

test('there are many trees and none of them stands in the water', () => {
  expect(forest.trees.length).toBeGreaterThan(250);
  for (const { x, z } of forest.trees) expect(heightAt(x, z)).toBeGreaterThan(0.4);
});

test('the forest leaves room for every clearing and for the trail', () => {
  for (const { x, z } of forest.trees) {
    for (const clearing of clearings) {
      const away = Math.hypot(x - clearing.x, z - clearing.z);
      expect(away).toBeGreaterThan(clearing.radius);
    }
    expect(fromTrail(x, z)).toBeGreaterThan(1.5);
  }
});

test('the same forest grows every time', () => {
  expect(plantForest(clearings).trees).toEqual(forest.trees);
});

test('the walls stand behind many trees, but one can walk between any two of them', () => {
  const atSides = forest.trees.filter(({ x }) => Math.abs(x) > HALF - 6);
  expect(atSides.length).toBeGreaterThan(130);
  const body = 0.3;
  for (const [i, tree] of forest.trees.entries())
    for (const other of forest.trees.slice(0, i))
      expect(Math.hypot(tree.x - other.x, tree.z - other.z)).toBeGreaterThan(
        tree.radius + other.radius + 2 * body,
      );
});
