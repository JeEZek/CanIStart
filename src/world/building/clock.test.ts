import { afterEach, expect, test } from 'vitest';
import { clock, isBuilding, LONG, partOf, RUNS_AT, SPANS } from './clock.ts';

afterEach(() => {
  clock.value = 0;
});

test('one layer comes after the other, and the picture is finished before the visitor comes', () => {
  const spans = Object.values(SPANS);
  const begins = spans.map(([from]) => from);
  expect(begins).toEqual(begins.toSorted((one, other) => one - other));
  for (const [from, to] of spans) expect(to).toBeGreaterThan(from);
  expect(SPANS.sky[1]).toBeLessThan(SPANS.colour[0]);
  expect(SPANS.colour[0]).toBeLessThan(LONG.builds);
  expect(SPANS.colour[1]).toBeLessThan(RUNS_AT - 2);
});

test('a layer is not there before its time and stays when it is done', () => {
  const [from, to] = SPANS.roads;
  expect(partOf('roads', 0)).toBe(0);
  expect(partOf('roads', from)).toBe(0);
  expect(partOf('roads', (from + to) / 2)).toBeCloseTo(0.5);
  expect(partOf('roads', to)).toBe(1);
  expect(partOf('roads', RUNS_AT + 600)).toBe(1);
});

test('it is built from the first screen until he may run', () => {
  expect(isBuilding()).toBe(true);
  clock.value = RUNS_AT;
  expect(isBuilding()).toBe(false);
});
