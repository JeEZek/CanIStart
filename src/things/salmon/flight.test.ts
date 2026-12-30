import { expect, test } from 'vitest';
import { type Flight, thrownAt } from './flight.ts';

const THROW: Flight = {
  from: { x: 0, y: 0.5, z: 0 },
  to: { x: 4, y: 0, z: -2 },
  peak: 3,
  long: 60,
  age: 0,
};

test('it begins and ends where it should, and it is as high as somebody wants', () => {
  const way = Array.from({ length: 61 }, (_, age) => thrownAt({ ...THROW, age }));
  expect(way[0]).toMatchObject(THROW.from);
  expect(way[60]?.x).toBeCloseTo(4);
  expect(way[60]?.y).toBeCloseTo(0);
  expect(way[60]?.z).toBeCloseTo(-2);
  expect(Math.max(...way.map(({ y }) => y))).toBeCloseTo(3, 1);
});

test('it looks up while it rises and down while it falls', () => {
  expect(thrownAt(THROW).steep).toBeGreaterThan(1);
  expect(thrownAt({ ...THROW, age: 60 }).steep).toBeLessThan(-1);
});
