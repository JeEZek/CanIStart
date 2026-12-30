import { expect, test } from 'vitest';
import { hearFrom } from './distance.ts';

const him = { x: 10, z: -4 };
const from = (right: number, near: number) => hearFrom(him, { x: him.x + right, z: him.z + near });

test('what is near is as loud as it was made', () => {
  expect(from(0, 0)).toEqual({ loud: 1, side: 0 });
  expect(from(2, 2).loud).toBe(1);
});

test('the farther away something is, the softer it gets', () => {
  const loud = [3, 6, 10.5, 20, 41].map((far) => from(0, far).loud);
  expect(loud).toEqual([...loud].sort((one, other) => other - one));
  expect(from(0, 10.5).loud).toBeCloseTo(0.5);
  expect(from(0, 43).loud).toBe(0);
});

test('it comes from the side on which it is, but never from one loudspeaker alone', () => {
  expect(from(-6.5, 0).side).toBeCloseTo(-0.5);
  expect(from(6.5, 0).side).toBeCloseTo(0.5);
  expect(from(40, 0).side).toBe(0.8);
});
