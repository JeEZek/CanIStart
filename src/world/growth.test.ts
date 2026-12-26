import { expect, test } from 'vitest';
import { landAt, sizeAt, waveAt } from './growth.ts';

test('nothing is there before the wave comes', () => {
  expect(sizeAt(9, 10)).toBe(0);
});

test('a thing jumps a little over its size and then has it', () => {
  expect(sizeAt(13.5, 10)).toBeGreaterThan(1);
  expect(sizeAt(15, 10)).toBe(1);
  expect(sizeAt(99, 10)).toBe(1);
});

test('the land rises when the wave passes', () => {
  expect(landAt(0, 0)).toBe(0);
  expect(landAt(2.5, 0)).toBeCloseTo(0.5);
  expect(landAt(5, 0)).toBe(1);
});

test('at the end the farthest thing has its full size', () => {
  expect(waveAt(0, 40)).toBe(0);
  expect(sizeAt(waveAt(1, 40), 40)).toBe(1);
  expect(waveAt(2, 40)).toBe(waveAt(1, 40));
});
