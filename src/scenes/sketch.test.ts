import { expect, test } from 'vitest';
import { frameOf } from '../ui/map/plan.ts';
import { findTrees } from '../ui/map/village.ts';
import { plantForest } from '../world/forest.ts';
import { HALF, heightAt, LAKE, SQUARE, START } from '../world/map.ts';
import { ROADS } from '../world/roads.ts';
import { ROOM } from './places.ts';
import { sketchWorld } from './sketch.ts';

const sketch = sketchWorld(ROOM, plantForest(ROOM, []).trees);

test('the lake on the map lies around the water', () => {
  for (const { x, z } of sketch.lake) expect(heightAt(x, z)).toBeGreaterThan(-0.3);
  expect(heightAt(LAKE.x, LAKE.z)).toBeLessThan(0);
  const right = Math.max(...sketch.lake.map(({ x }) => x));
  const left = Math.min(...sketch.lake.map(({ x }) => x));
  expect(LAKE.x).toBeGreaterThan(left);
  expect(LAKE.x).toBeLessThan(right);
});

test('it shows every place, and no tree of its forest hides one', () => {
  expect(sketch.tasks).toHaveLength(ROOM.length);
  const at = frameOf(HALF);
  const trees = findTrees(sketch, at);
  expect(trees.length).toBeGreaterThan(12);
  for (const { spot } of trees)
    for (const place of sketch.tasks.map(at))
      expect(Math.hypot(spot[0] - place[0], spot[1] - place[1])).toBeGreaterThan(22);
});

test('everything on the map lies on the land', () => {
  const { lake, square, roads, shop, lighthouse, houses, trees, tasks } = sketch;
  const all = [...lake, ...square, ...roads.flat(), shop, lighthouse, ...houses, ...trees];
  for (const { x, z } of [...all, ...tasks])
    expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThanOrEqual(HALF);
});

test('the first road on the map begins where the visitor starts, and all others are there too', () => {
  const [first] = sketch.roads;
  const [begins] = first ?? [];
  expect(Math.hypot((begins?.x ?? 99) - START.x, (begins?.z ?? 99) - START.z)).toBeLessThan(10);
  expect(sketch.roads).toHaveLength(Object.keys(ROADS).length);
});

test('the square on the map lies around the middle of the village', () => {
  for (const { x, z } of sketch.square)
    expect(Math.hypot(x - SQUARE.x, z - SQUARE.z)).toBeGreaterThan(SQUARE.radius - 2);
  expect(sketch.square.length).toBeGreaterThan(12);
});
