import { expect, test } from 'vitest';
import { PEDESTAL_HIGH } from './places.ts';
import { leanAt, SLAM, TIPS, topAt, YANK } from './wayDown.ts';

const LYING = leanAt(0, SLAM);

test('the board creeps over its edge, hangs there, and then comes faster and faster', () => {
  for (const from of [0, -0.2, -TIPS]) {
    const way = Array.from({ length: SLAM + 1 }, (_, i) => leanAt(from, i));
    expect(way[0]).toBeCloseTo(from);
    expect(way[YANK - 5]).toBeCloseTo(-TIPS);
    expect(way[YANK]).toBeCloseTo(-TIPS);
    const steps = way.slice(1).map((lean, i) => (way[i] ?? 0) - lean);
    expect(Math.max(...steps)).toBeLessThan(0.12);
    // Only the air just above the ground brakes it.
    const falls = steps.slice(YANK, -4);
    expect(falls).toEqual(falls.toSorted((one, other) => one - other));
  }
});

test('it bounces twice and then lies still', () => {
  const highs = Array.from({ length: 60 }, (_, i) => leanAt(0, SLAM + i) - LYING);
  const tops = highs.filter((high, i) => high > (highs[i - 1] ?? 0) && high >= (highs[i + 1] ?? 0));
  expect(tops).toHaveLength(2);
  expect(tops[1]).toBeLessThan((tops[0] ?? 0) / 2);
  expect(Math.min(...highs)).toBeCloseTo(0);
  expect(highs.at(-1)).toBeCloseTo(0);
});

test('one end lies on the rim of the pedestal and the other one on the ground', () => {
  expect(LYING).toBeLessThan(-Math.PI / 2);
  expect(topAt(0)).toBeGreaterThan(PEDESTAL_HIGH);
  expect(topAt(3.4)).toBeLessThan(0.17);
});
