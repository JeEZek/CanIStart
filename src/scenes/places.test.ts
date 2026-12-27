import { expect, test } from 'vitest';
import type { Circle } from '../core/walk.ts';
import { plantForest } from '../world/forest.ts';
import { HALF, HILL, HOUSES, heightAt, type Point, SQUARE, START } from '../world/map.ts';
import { fromRoads } from '../world/roads.ts';
import { fromSquare } from '../world/square.ts';
import { AT_THE_LAKE, EXTRAS_LOOKS, EXTRAS_ROOM, IN_THE_FOREST } from './extras.ts';
import { PLACES, ROOM } from './places.ts';

const HOUSE_ROOM = 2.6;
const HILL_ROOM = 4.5;
const between = (one: Point, other: Point) => Math.hypot(one.x - other.x, one.z - other.z);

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

test('nobody has to run far for the first thing, and all others lie around the square', () => {
  expect(between(PLACES.hand, START)).toBeGreaterThan(10);
  expect(between(PLACES.hand, START)).toBeLessThan(14);
  for (const place of ROOM) expect(between(place, SQUARE)).toBeLessThan(36);
});

test('every thing stands near a road, and none of them near to another one', () => {
  ROOM.forEach((place, i) => {
    expect(fromRoads(place.x, place.z), `${place.x}, ${place.z}`).toBeLessThan(
      place === PLACES.salmon ? 15 : 7,
    );
    for (const other of ROOM.slice(i + 1)) expect(between(place, other)).toBeGreaterThan(12.5);
  });
});

test('the square stays free, only the professor stands in its middle', () => {
  const { obstacles } = plantForest([...ROOM, ...EXTRAS_ROOM], EXTRAS_LOOKS);
  for (const { x, z } of [...obstacles, ...EXTRAS_ROOM])
    expect(fromSquare(x, z), `${x}, ${z}`).toBeGreaterThan(0);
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

test('every joke stands alone', () => {
  EXTRAS_ROOM.forEach((joke, i) => {
    for (const other of EXTRAS_ROOM.slice(i + 1))
      expect(between(joke, other), `${joke.x}, ${joke.z}`).toBeGreaterThan(6.5);
  });
});
