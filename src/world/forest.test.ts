import { expect, test } from 'vitest';
import { plantForest } from './forest.ts';
import { heightAt } from './map.ts';
import { fromTrail } from './trail.ts';

const forest = plantForest();

test('there are many trees and none of them stands in the water', () => {
  expect(forest.length).toBeGreaterThan(250);
  for (const { x, z } of forest) expect(heightAt(x, z)).toBeGreaterThan(0.4);
});

test('the forest leaves room for the trail', () => {
  for (const { x, z } of forest) expect(fromTrail(x, z)).toBeGreaterThan(1.5);
});

test('the same forest grows every time', () => {
  expect(plantForest()).toEqual(forest);
});

test('one can walk between any two trees', () => {
  const body = 0.3;
  for (const [i, tree] of forest.entries())
    for (const other of forest.slice(0, i))
      expect(Math.hypot(tree.x - other.x, tree.z - other.z)).toBeGreaterThan(
        tree.radius + other.radius + 2 * body,
      );
});
