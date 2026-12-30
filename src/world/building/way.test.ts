import { expect, test } from 'vitest';
import { createWay, visitAll } from './way.ts';

test('it runs equally fast through all points, however far apart they are', () => {
  const way = createWay({ x: 0, z: 0 });
  way.run([way.end, { x: 12, z: 0 }, { x: 12, z: 36 }], 1, 5);
  expect(way.placeAt(0.5)).toMatchObject({ x: 0, z: 0 });
  expect(way.placeAt(1.5).x).toBeCloseTo(6);
  expect(way.placeAt(2).x).toBeCloseTo(12);
  expect(way.placeAt(2).z).toBeCloseTo(0);
  expect(way.placeAt(3.5).z).toBeCloseTo(18);
  for (const now of [5, 99]) expect(way.placeAt(now)).toMatchObject({ x: 12, z: 36 });
});

test('it hops from one point to the next and stops there for a moment', () => {
  const way = createWay({ x: 0, z: 0 });
  way.hop(
    [
      { x: 10, z: 0 },
      { x: 10, y: 8, z: 4 },
    ],
    0,
    2,
  );
  expect(way.placeAt(0.35).x).toBeGreaterThan(5);
  for (const now of [0.71, 0.85, 0.99]) expect(way.placeAt(now).x).toBeCloseTo(10);
  expect(way.placeAt(1.8)).toMatchObject({ x: 10, y: 8, z: 4 });
});

test('it knows when it comes nearest to a place, and only looks at a part of its way', () => {
  const way = createWay({ x: 0, z: 0 });
  way.run([way.end, { x: 12, z: 0 }], 0, 1);
  way.run([way.end, { x: 0, z: 0 }], 1, 2);
  expect(way.passesAt(6, 3, 0, 1)).toBeCloseTo(0.5);
  expect(way.passesAt(6, 3, 1, 2)).toBeCloseTo(1.5);
  expect(way.passesAt(12, 0, 0, 2)).toBeCloseTo(1);
});

test('it always goes to the nearest one that is left', () => {
  const [a, b, c] = [
    { x: 9, z: 0 },
    { x: 2, z: 0 },
    { x: -4, z: 0 },
  ];
  expect(visitAll({ x: 0, z: 0 }, [a, b, c])).toEqual([b, c, a]);
});
