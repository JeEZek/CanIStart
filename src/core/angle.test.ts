import { expect, test } from 'vitest';
import { viewAngle } from './angle.ts';

const visibleWidth = (aspect: number) => Math.tan((viewAngle(aspect) * Math.PI) / 360) * aspect;

test('every wide window has the same angle', () => {
  expect(viewAngle(16 / 9)).toBeCloseTo(35);
  expect(viewAngle(21 / 9)).toBeCloseTo(35);
});

test('a phone held upright sees the same width as a small window', () => {
  expect(visibleWidth(0.45)).toBeCloseTo(visibleWidth(1.3));
});
