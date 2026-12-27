import { expect, test } from 'vitest';
import { HALF } from '../map.ts';
import { digSoil } from './soil.ts';
import { findGreen, keepsAt, LEVELS, SIGHT, TURF, turfInSight } from './tiles.ts';

/** About what the camera of the game sees behind somebody in the meadow. */
const eye = { x: 3, y: 6.1, z: 20, wide: 0.56, down: 0.255, begins: 8 };

test('there is turf wherever the camera sees the ground from near', () => {
  const seen = turfInSight(eye);
  for (let away = 8; away < SIGHT - 5; away += 0.7)
    for (let side = -1; side <= 1; side += 0.1) {
      const x = eye.x + side * eye.wide * away;
      const z = eye.z - away;
      const isCovered = seen.some(
        (one) => Math.abs(one.x - x) <= TURF / 2 && Math.abs(one.z - z) <= TURF / 2,
      );
      expect(isCovered, `${x}, ${z}`).toBe(true);
    }
});

test('it lies in a fixed pattern, never twice, and not outside of the land', () => {
  const seen = turfInSight({ ...eye, x: 41, z: 47 });
  expect(new Set(seen.map(({ x, z }) => `${x} ${z}`)).size).toBe(seen.length);
  for (const { x, z } of seen) {
    expect(Math.abs((x - TURF / 2) % TURF)).toBe(0);
    expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThan(HALF);
  }
});

test('from high above there is none', () => {
  expect(turfInSight({ ...eye, y: 40 })).toHaveLength(0);
});

test('a piece has all blades that the graphics card wants to show there', () => {
  for (const { x, z, away } of turfInSight(eye)) {
    const nearest = Math.hypot(
      Math.max(0, Math.abs(x - eye.x) - TURF / 2),
      Math.max(0, Math.abs(z - eye.z) - TURF / 2),
    );
    const part = LEVELS.findLast(({ from }) => away >= from)?.part ?? 0;
    expect(part).toBeGreaterThanOrEqual(keepsAt(nearest));
  }
});

test('turf that nobody can see is left out', () => {
  const isGreen = findGreen(digSoil());
  expect(isGreen({ x: 27, z: -3, away: 0 })).toBe(false);
  expect(isGreen({ x: -11, z: 41, away: 0 })).toBe(true);
});
