import { expect, test } from 'vitest';
import { createStay } from './stay.ts';

const LONG = 600;
const wait = (stay: (far: number) => number, far: number, steps: number): number => {
  let loud = 0;
  for (let i = 0; i < steps; i++) loud = stay(far);
  return loud;
};

test('one hears it as soon as he is near, and not before', () => {
  const stay = createStay(8, LONG);
  expect(stay(20)).toBe(0);
  expect(stay(9)).toBe(0);
  expect(stay(7)).toBe(1);
});

test('after a while it fades, and then it is quiet for whoever stays', () => {
  const stay = createStay(8, LONG);
  expect(wait(stay, 5, LONG - 45)).toBeCloseTo(0.5);
  expect(wait(stay, 5, 1000)).toBe(0);
});

test('somebody only takes a few steps back, and it stays quiet. When he comes back from far away it begins again', () => {
  const stay = createStay(8, LONG);
  wait(stay, 5, LONG);
  expect(stay(10)).toBe(0);
  expect(stay(5)).toBe(0);
  stay(13);
  expect(stay(5)).toBe(1);
});
