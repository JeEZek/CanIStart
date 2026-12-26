import { expect, test } from 'vitest';
import { landAt, waveAt } from './growth.ts';

test('the land rises when the wave passes', () => {
  expect(landAt(0, 0)).toBe(0);
  expect(landAt(2.5, 0)).toBeCloseTo(0.5);
  expect(landAt(5, 0)).toBe(1);
});

test('at the end the farthest corner has its full height', () => {
  expect(waveAt(0, 40)).toBe(0);
  expect(landAt(waveAt(1, 40), 40)).toBe(1);
  expect(waveAt(2, 40)).toBe(waveAt(1, 40));
});
