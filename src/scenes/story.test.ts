import { expect, test } from 'vitest';
import { beginning, isFree, sayYes } from './story.ts';

test('the visitor may run only after the yes', () => {
  expect(isFree(beginning)).toBe(false);
  const story = sayYes(beginning);
  expect(isFree(story)).toBe(true);
  expect(sayYes(story)).toBe(story);
});
