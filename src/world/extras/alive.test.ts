import { expect, test } from 'vitest';
import { blink, lookAt, shortTurn } from './alive.ts';

test('an eye is open most of the time and closes for a moment', () => {
  const open = Array.from({ length: 370 }, (_, i) => blink(i / 100));
  const closed = open.filter((part) => part < 1);
  expect(closed.length).toBeGreaterThan(5);
  expect(closed.length).toBeLessThan(30);
});

test('a turn takes the short way', () => {
  expect(shortTurn(Math.PI * 1.5)).toBeCloseTo(-Math.PI / 2);
  expect(shortTurn(-0.3)).toBeCloseTo(-0.3);
});

test('a head turns to the visitor, but not farther than its neck can', () => {
  expect(lookAt({ x: 1, z: 1 }, 1)).toBeCloseTo(Math.PI / 4);
  expect(lookAt({ x: 1, z: 1 }, 1, 0.5)).toBeCloseTo(Math.PI / 4 - 0.5);
  expect(lookAt({ x: -5, z: 0 }, 0.6)).toBe(-0.6);
});
