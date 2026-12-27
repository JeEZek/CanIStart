import { expect, test } from 'vitest';
import { plantForest } from '../world/forest.ts';
import { HALF, heightAt, LAKE, SQUARE, START } from '../world/map.ts';
import { ROADS } from '../world/roads.ts';
import { ROOM } from './places.ts';
import { sketchWorld } from './sketch.ts';

const sketch = sketchWorld(ROOM, plantForest(ROOM, []).trees);

test('the land on the map is the land of the world, with all its corners', () => {
  for (const { x, z } of sketch.land) {
    expect(Math.max(Math.abs(x), Math.abs(z))).toBeCloseTo(HALF, -0.5);
    expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThan(sketch.reach);
  }
  for (const x of [-HALF, HALF])
    for (const z of [-HALF, HALF])
      expect(Math.min(...sketch.land.map((one) => Math.hypot(one.x - x, one.z - z)))).toBeLessThan(
        1,
      );
});

test('the lake on the map lies around the water', () => {
  for (const { x, z } of sketch.lake) expect(heightAt(x, z)).toBeGreaterThan(-0.3);
  expect(heightAt(LAKE.x, LAKE.z)).toBeLessThan(0);
  const right = Math.max(...sketch.lake.map(({ x }) => x));
  const left = Math.min(...sketch.lake.map(({ x }) => x));
  expect(LAKE.x).toBeGreaterThan(left);
  expect(LAKE.x).toBeLessThan(right);
});

test('it shows every place, and no tree hides one', () => {
  expect(sketch.places).toHaveLength(ROOM.length);
  expect(sketch.trees.length).toBeGreaterThan(12);
  for (const tree of sketch.trees)
    for (const place of sketch.places)
      expect(Math.hypot(tree.x - place.x, tree.z - place.z)).toBeGreaterThan(8);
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
