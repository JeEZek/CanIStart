import { expect, test } from 'vitest';
import { groundAt, SQUARE } from './map.ts';
import { fromSquare, SQUARE_EDGE } from './square.ts';

const ways = SQUARE_EDGE.map(({ x, z }) => Math.hypot(x - SQUARE.x, z - SQUARE.z));

test('its edge goes once around the middle, and nobody has drawn it with a compass', () => {
  for (const { x, z } of SQUARE_EDGE) expect(Math.abs(fromSquare(x, z))).toBeLessThan(0.11);
  expect(fromSquare(SQUARE.x, SQUARE.z)).toBeLessThan(-SQUARE.radius + 1);
  expect(Math.min(...ways)).toBeGreaterThan(SQUARE.radius - 1);
  expect(Math.max(...ways) - Math.min(...ways)).toBeGreaterThan(1);
});

test('the village stands on level ground', () => {
  const heights = SQUARE_EDGE.map(({ x, z }) => groundAt(x, z));
  expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(0.05);
});
