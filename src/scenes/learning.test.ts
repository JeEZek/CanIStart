import { expect, test } from 'vitest';
import { NO_WISH } from '../core/input.ts';
import { STILL } from '../core/walk.ts';
import { createLearning } from './learning.ts';

const quiet = { isSpeaking: false };
const after = (way: number) => ({ ...STILL, way });

test('nobody has to be told to run any more as soon as he runs', () => {
  const learns = createLearning(quiet);
  expect(learns(after(0), NO_WISH)).toEqual({ run: true, jump: true });
  expect(learns(after(5), NO_WISH)).toEqual({ run: false, jump: true });
});

test('who has jumped once or has taken hold of something once knows what space does', () => {
  for (const wish of [
    { ...NO_WISH, jump: true },
    { ...NO_WISH, grabs: 'near' as const },
  ]) {
    const learns = createLearning(quiet);
    expect(learns(after(0), wish)).toEqual({ run: true, jump: false });
    expect(learns(after(1), NO_WISH)).toEqual({ run: true, jump: false });
  }
});

test('who runs very far without a jump does not want one', () => {
  expect(createLearning(quiet)(after(100), NO_WISH)).toEqual({ run: false, jump: false });
});

test('while something else tells him what to do, nothing is taught', () => {
  const learns = createLearning({ isSpeaking: true });
  expect(learns(after(0), NO_WISH)).toEqual({ run: false, jump: false });
});
