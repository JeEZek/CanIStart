import { expect, test } from 'vitest';
import { leftAt, toThing, toWorld } from './placing.ts';

const spot = { x: 10, z: 20, turn: 0.7 };

test('there and back again is the same point', () => {
  const back = toThing(spot, toWorld(spot, { x: 3, z: -4 }));
  expect(back.x).toBeCloseTo(3);
  expect(back.z).toBeCloseTo(-4);
});

test('a thing that is turned by a quarter looks to the right', () => {
  const inFront = toWorld({ ...spot, turn: Math.PI / 2 }, { x: 0, z: 2 });
  expect(inFront.x).toBeCloseTo(12);
  expect(inFront.z).toBeCloseTo(20);
});

test('what stands between the camera and the visitor makes room', () => {
  const banner = { x: 1, z: 30, radius: 3 };
  expect(leftAt(banner, { x: 0, z: 40 }, 6)).toBe(1);
  expect(leftAt(banner, { x: 0, z: 34 }, 6)).toBe(0);
  expect(leftAt(banner, { x: 9, z: 34 }, 6)).toBe(1);
});
