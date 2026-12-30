import { expect, test } from 'vitest';
import { drawLine } from './ink.ts';

const corners = [
  [0, 0],
  [10, 0],
  [10, 10],
] as const;

test('an open line begins at the first spot and ends at the last one', () => {
  const line = drawLine(corners);
  expect(line.startsWith('M0 0')).toBe(true);
  expect(line.endsWith('L10 10')).toBe(true);
});

test('a closed line comes back to where it began', () => {
  const line = drawLine(corners, true);
  expect(line.startsWith('M5 5')).toBe(true);
  expect(line.endsWith('5 5Z')).toBe(true);
});

test('fewer than two spots are no line', () => {
  expect(drawLine([])).toBe('');
  expect(drawLine([[1, 1]])).toBe('');
});
