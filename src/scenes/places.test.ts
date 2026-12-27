import { expect, test } from 'vitest';
import type { Circle } from '../core/walk.ts';
import { HALF, HILL, HOUSES, heightAt, START } from '../world/map.ts';
import { TRAIL_POINTS } from '../world/trail.ts';
import { AT_THE_LAKE, EXTRAS_ROOM, IN_THE_FOREST } from './extras.ts';
import { PLACES, ROOM } from './places.ts';

const HOUSE_ROOM = 2.6;
const HILL_ROOM = 4.5;

function expectRoom(all: readonly Circle[]): void {
  all.forEach((one, i) => {
    for (const other of all.slice(i + 1)) {
      const away = Math.hypot(one.x - other.x, one.z - other.z);
      expect(away, `${one.x}, ${one.z} and ${other.x}, ${other.z}`).toBeGreaterThan(
        one.radius + other.radius,
      );
    }
  });
}

test('things, jokes and houses do not stand in each other', () => {
  const houses = HOUSES.map(({ x, z }) => ({ x, z, radius: HOUSE_ROOM }));
  expectRoom([...ROOM, ...IN_THE_FOREST, ...houses, { ...HILL, radius: HILL_ROOM }]);
  expectRoom(AT_THE_LAKE);
});

test('only the salmon stands in the water', () => {
  for (const place of Object.values(PLACES))
    expect(heightAt(place.x, place.z) > 0).toBe(place !== PLACES.salmon);
});

test('the jokes of the forest stand on dry land', () => {
  for (const { x, z } of IN_THE_FOREST) expect(heightAt(x, z)).toBeGreaterThan(0.3);
});

test('it is nearly flat under every thing', () => {
  for (const { x, z, radius } of ROOM.filter((place) => place !== PLACES.salmon)) {
    const heights = Array.from({ length: 24 }, (_, i) => {
      const away = radius * (i % 2 ? 0.9 : 0.5);
      return heightAt(x + Math.cos(i) * away, z + Math.sin(i) * away);
    });
    expect(Math.max(...heights) - Math.min(...heights), `${x}, ${z}`).toBeLessThan(1);
  }
});

test('nobody has to run far for the first thing, and never far for the next one', () => {
  const ways = ROOM.map(({ x, z }, i) => {
    const from = ROOM[i - 1] ?? START;
    return Math.hypot(x - from.x, z - from.z);
  });
  expect(ways[0]).toBeGreaterThan(10);
  expect(ways[0]).toBeLessThan(14);
  for (const way of ways.slice(1)) {
    expect(way).toBeGreaterThan(15);
    expect(way).toBeLessThan(25);
  }
});

test('the trail passes all things in the order of the table', () => {
  const nearest = ROOM.map(({ x, z }) => {
    const ways = TRAIL_POINTS.map((point) => Math.hypot(x - point.x, z - point.z));
    expect(Math.min(...ways), `${x}, ${z}`).toBeLessThan(9);
    return ways.indexOf(Math.min(...ways));
  });
  expect(nearest).toEqual([...nearest].sort((a, b) => a - b));
});

test('everything lies ahead of the visitor and inside of the land', () => {
  for (const { x, z } of [...ROOM, ...EXTRAS_ROOM]) {
    expect(z).toBeLessThan(START.z);
    expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThan(HALF - 3);
  }
});

test('nobody takes a joke for a part of the thing beside it', () => {
  for (const joke of EXTRAS_ROOM)
    for (const { x, z } of ROOM)
      expect(Math.hypot(joke.x - x, joke.z - z), `${joke.x}, ${joke.z}`).toBeGreaterThan(10);
});
