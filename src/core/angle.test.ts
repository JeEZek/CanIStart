import { expect, test } from 'vitest';
import { viewAngle } from './angle.ts';

const visibleWidth = (aspect: number, angle?: number) =>
  Math.tan((viewAngle(aspect, angle) * Math.PI) / 360) * aspect;

test('every wide window has the same angle', () => {
  expect(viewAngle(16 / 9)).toBeCloseTo(35);
  expect(viewAngle(21 / 9)).toBeCloseTo(35);
  expect(viewAngle(16 / 9, 50)).toBeCloseTo(50);
});

test('a phone held upright sees the same width as a small window', () => {
  expect(visibleWidth(0.45)).toBeCloseTo(visibleWidth(1.3));
  expect(visibleWidth(0.45, 50)).toBeCloseTo(visibleWidth(1.3, 50));
});
