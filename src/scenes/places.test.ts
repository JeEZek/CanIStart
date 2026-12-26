import { expect, test } from 'vitest';
import type { Circle } from '../core/walk.ts';
import { HALF, HILL, HOUSES, heightAt, START } from '../world/map.ts';
import { fromTrail } from '../world/trail.ts';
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

test('things and houses do not stand in each other', () => {
  const houses = HOUSES.map(({ x, z }) => ({ x, z, radius: HOUSE_ROOM }));
  expectRoom([...ROOM, ...houses, { ...HILL, radius: HILL_ROOM }]);
});

test('every thing stands on dry land', () => {
  for (const { x, z } of ROOM) expect(heightAt(x, z)).toBeGreaterThan(0.3);
});

test('it is nearly flat under every thing', () => {
  for (const { x, z, radius } of ROOM) {
    const heights = Array.from({ length: 24 }, (_, i) => {
      const away = radius * (i % 2 ? 0.9 : 0.5);
      return heightAt(x + Math.cos(i) * away, z + Math.sin(i) * away);
    });
    expect(Math.max(...heights) - Math.min(...heights), `${x}, ${z}`).toBeLessThan(1);
  }
});

test('nobody has to run far for the first thing', () => {
  const { x, z } = PLACES.hand;
  const way = Math.hypot(x - START.x, z - START.z);
  expect(way).toBeGreaterThan(10);
  expect(way).toBeLessThan(14);
});

test('the trail passes every thing', () => {
  for (const { x, z } of ROOM) expect(fromTrail(x, z), `${x}, ${z}`).toBeLessThan(9);
});

test('everything lies ahead of the visitor and inside of the land', () => {
  for (const { x, z } of ROOM) {
    expect(z).toBeLessThan(START.z);
    expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThan(HALF - 3);
  }
});
