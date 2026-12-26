import { expect, test } from 'vitest';
import { HALF, START } from '../world/map.ts';
import { ROOM } from './places.ts';
import { sketchWorld } from './sketch.ts';

const sketch = sketchWorld(ROOM);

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

test('it shows every place', () => {
  expect(sketch.places).toHaveLength(ROOM.length);
});

test('the trail begins where the visitor starts', () => {
  const [first] = sketch.trail;
  expect(Math.hypot((first?.x ?? 99) - START.x, (first?.z ?? 99) - START.z)).toBeLessThan(10);
});
