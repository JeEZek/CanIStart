import { expect, test } from 'vitest';
import { maxPixels, pixelRatio } from './pixels.ts';

test('a small window is drawn as sharp as the screen can show', () => {
  expect(pixelRatio(800, 600, 2, maxPixels(false))).toBe(2);
});

test.each([
  ['a big sharp monitor', 2560, 1440, 2, false],
  ['a new phone', 412, 915, 3.5, true],
])('%s stays inside the limit', (_, width, height, screen, isPhone) => {
  const ratio = pixelRatio(width, height, screen, maxPixels(isPhone));
  expect(ratio).toBeLessThan(screen);
  expect(width * height * ratio ** 2).toBeCloseTo(maxPixels(isPhone));
});
