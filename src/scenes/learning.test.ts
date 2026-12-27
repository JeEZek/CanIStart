import { expect, test } from 'vitest';
import { NO_WISH } from '../core/input.ts';
import { STILL } from '../core/walk.ts';
import { createLearning } from './learning.ts';

const quiet = { isSpeaking: false };
const after = (way: number) => ({ ...STILL, way });

test('somebody who only runs keeps the hint for a while', () => {
  const learns = createLearning(quiet);
  expect(learns(after(30), NO_WISH)).toBe(false);
  expect(learns(after(100), NO_WISH)).toBe(true);
});

test('who has jumped once or has taken hold of something once needs no hint any more', () => {
  for (const wish of [
    { ...NO_WISH, jump: true },
    { ...NO_WISH, grabs: 'near' as const },
  ]) {
    const learns = createLearning(quiet);
    expect(learns(after(1), wish)).toBe(false);
    expect(learns(after(30), NO_WISH)).toBe(true);
  }
});

test('while something else tells him what to do, the hint is quiet', () => {
  expect(createLearning({ isSpeaking: true })(after(0), NO_WISH)).toBe(true);
});
