import { expect, test } from 'vitest';
import { frameOf } from '../ui/map/plan.ts';
import { THINGS } from '../ui/map/things.ts';
import { findTrees } from '../ui/map/village.ts';
import { plantForest } from '../world/forest.ts';
import { HALF, heightAt, LAKE, SQUARE, START } from '../world/map.ts';
import { ROADS } from '../world/roads.ts';
import { PLACES, ROOM } from './places.ts';
import { sketchWorld } from './sketch.ts';
import { TASKS } from './texts.ts';

const sketch = sketchWorld(plantForest(ROOM, []).trees);

test('the lake on the map lies around the water', () => {
  for (const { x, z } of sketch.lake) expect(heightAt(x, z)).toBeGreaterThan(-0.3);
  expect(heightAt(LAKE.x, LAKE.z)).toBeLessThan(0);
  const right = Math.max(...sketch.lake.map(({ x }) => x));
  const left = Math.min(...sketch.lake.map(({ x }) => x));
  expect(LAKE.x).toBeGreaterThan(left);
  expect(LAKE.x).toBeLessThan(right);
});

test('it shows every place in the order of the list, with the words of the list', () => {
  expect(sketch.tasks.map(({ name }) => name)).toEqual(Object.keys(PLACES));
  for (const { name, x, z, text } of sketch.tasks) {
    const place = PLACES[name as keyof typeof PLACES];
    expect([x, z]).toEqual([place.x, place.z]);
    expect(text).toBe(TASKS[name as keyof typeof PLACES]);
  }
});

test('every broken thing has a drawing for the map', () => {
  expect(Object.keys(THINGS).toSorted()).toEqual(Object.keys(PLACES).toSorted());
});

test('there is a forest on the map, and no tree hides a place', () => {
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
