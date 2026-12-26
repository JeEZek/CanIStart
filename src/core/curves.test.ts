import { expect, test } from 'vitest';
import { smooth } from './curves.ts';

test('a smooth way begins at 0, ends at 1 and never leaves them', () => {
  expect([-1, 0, 0.5, 1, 2].map(smooth)).toEqual([0, 0, 0.5, 1, 1]);
  expect(smooth(0.1)).toBeLessThan(0.1);
  expect(smooth(0.9)).toBeGreaterThan(0.9);
});
