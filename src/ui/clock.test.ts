import { expect, test } from 'vitest';
import { waited } from './clock.ts';

test('the robot has waited nearly a day', () => {
  expect(waited(0)).toBe('23h 59m 55s');
  expect(waited(4.9)).toBe('23h 59m 59s');
  expect(waited(5)).toBe('24h 0m 0s');
});
