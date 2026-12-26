import { expect, test } from 'vitest';
import { countUnseen, isLost } from './search.ts';

function run(seconds: number, distance: number, steps = 0): number {
  for (let i = 0; i < seconds * 60; i++) steps = countUnseen(steps, distance);
  return steps;
}

test('whoever sees nothing broken for a while is lost', () => {
  expect(isLost(run(8, 30))).toBe(false);
  expect(isLost(run(13, 30))).toBe(true);
});

test('as soon as he sees something he is not lost any more', () => {
  expect(isLost(run(1, 5, run(60, 30)))).toBe(false);
});
