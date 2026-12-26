import { expect, test } from 'vitest';
import { arc, closer, smooth } from './curves.ts';

test('a smooth way begins at 0, ends at 1 and never leaves them', () => {
  expect([-1, 0, 0.5, 1, 2].map(smooth)).toEqual([0, 0, 0.5, 1, 1]);
  expect(smooth(0.1)).toBeLessThan(0.1);
  expect(smooth(0.9)).toBeGreaterThan(0.9);
});

test('a jump is highest in the middle', () => {
  expect([0, 0.5, 1].map(arc)).toEqual([0, 1, 0]);
});

test('step by step it comes to the goal', () => {
  let size = 0;
  for (let i = 0; i < 60; i++) size = closer(size, 1);
  expect(size).toBeGreaterThan(0.99);
  expect(size).toBeLessThan(1);
});
