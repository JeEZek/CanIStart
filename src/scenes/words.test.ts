import { expect, test } from 'vitest';
import type { Chapter } from './story.ts';
import { type Choices, wordsFor } from './words.ts';

const chosen: string[] = [];
const notes = (name: string) => () => void chosen.push(name);
const choices: Choices = {
  start: notes('start'),
  sayNotYet: notes('not yet'),
  sayNever: notes('never'),
  lookAround: notes('look around'),
  callKirill: notes('call Kirill'),
};
const memory = { time: null, isAllChecked: true, hasPromised: false };

/** What somebody hears who gives this answer. */
function answer(chapter: Chapter, i: number): string {
  const { text, choose } = wordsFor(chapter, 5, memory, choices)?.answers?.[i] ?? {};
  choose?.();
  return `${text}: ${chosen.pop()}`;
}

test('at the end one calls Kirill at once or looks around first', () => {
  expect(wordsFor('boasts', 5, memory, choices)?.answers).toHaveLength(2);
  expect(answer('boasts', 0)).toBe('Better call Kirill: call Kirill');
  expect(answer('boasts', 1)).toBe('Let me look around first: look around');
});
