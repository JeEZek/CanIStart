import { expect, test } from 'vitest';
import { HALF, WALL_TOP } from '../map.ts';
import { arrowAt, HOUSES_AT, PULLS, reaches, THINGS_AT } from './arrow.ts';
import { SPANS } from './clock.ts';

const farFrom = (now: number, { x, z }: { x: number; z: number }) => {
  const at = arrowAt(now);
  return Math.hypot(at.x - x, at.z - z);
};

test('it pulls the frame open from the far left corner to the near right one', () => {
  const [from, to] = SPANS.outline;
  expect(arrowAt(from)).toMatchObject({ x: -HALF, z: -HALF });
  expect(arrowAt(to)).toMatchObject({ x: HALF, z: HALF });
});

test('it holds the ground high up in the air and lets it go', () => {
  expect(arrowAt(PULLS.lets - 0.1)).toMatchObject({ x: PULLS.x, y: PULLS.high, z: PULLS.z });
  expect(arrowAt(SPANS.roads[0]).y).toBe(0);
});

test.each([
  ['houses', HOUSES_AT],
  ['things', THINGS_AT],
] as const)('it stands right on every place where it stamps the %s', (layer, places) => {
  const [from, to] = SPANS[layer];
  for (const place of places) {
    const now = reaches(layer, place);
    expect(now).toBeGreaterThanOrEqual(from);
    expect(now).toBeLessThanOrEqual(to);
    expect(farFrom(now, place)).toBeLessThan(0.1);
  }
  expect(new Set(places.map((place) => reaches(layer, place))).size).toBe(places.length);
});

test('its brush comes near to every place of the land', () => {
  for (let x = -HALF + 2; x < HALF; x += 4)
    for (let z = -HALF + 2; z < HALF; z += 4)
      expect(farFrom(reaches('trees', { x, z }), { x, z }), `${x}, ${z}`).toBeLessThan(12);
});

test('it pulls up all three walls', () => {
  const [from, to] = SPANS.sky;
  const each = (to - from) / 3;
  const tops = [0, 1, 2].map((i) => arrowAt(from + each * (i + 0.99)));
  expect(tops.map(({ x, z }) => [x, z])).toEqual([
    [-HALF, 0],
    [0, -HALF],
    [HALF, 0],
  ]);
  for (const { y } of tops) expect(y).toBe(WALL_TOP);
});
