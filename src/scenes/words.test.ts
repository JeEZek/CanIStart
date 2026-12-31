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
const memory = { hasThumbs: false, time: null, isAllChecked: true, hasPromised: false };

/** What somebody hears who gives this answer. */
function answer(chapter: Chapter, i: number): string {
  const { text, choose } = wordsFor(chapter, 5, memory, choices)?.answers?.[i] ?? {};
  choose?.();
  return `${text}: ${chosen.pop()}`;
}

test('on the first screen he has read the task, and only the clock of the waiting goes on', () => {
  const [first, later] = [0, 1].map((seconds) => wordsFor('asks', seconds, memory, choices));
  expect(first?.tasks?.map(({ state }) => state)).toEqual(['done', 'now', 'next']);
  expect(later?.report).not.toBe(first?.report);
  expect(later?.tasks).toEqual(first?.tasks);
});

test('on a phone he says how one runs, and on a computer the keys at the lower edge show it', () => {
  const howToRun = (hasThumbs: boolean) =>
    wordsFor('runs', 0, { ...memory, hasThumbs }, choices)?.report;
  expect(howToRun(false)).toBeUndefined();
  expect(howToRun(true)).toMatch(/thumb/);
  expect(howToRun(true)).not.toMatch(/mouse|key|Space/);
});

test('at the end one calls Kirill at once or looks around first', () => {
  expect(wordsFor('boasts', 5, memory, choices)?.answers).toHaveLength(2);
  expect(answer('boasts', 0)).toBe('Better call Kirill: call Kirill');
  expect(answer('boasts', 1)).toBe('Let me look around first: look around');
});

test('while he looks around the only answer is yes, and it calls Kirill', () => {
  const words = wordsFor('begs', 5, memory, choices);
  expect(words?.question).toBe('Can Kirill start?');
  expect(words?.answers).toHaveLength(1);
  expect(answer('begs', 0)).toBe('Yes: call Kirill');
});
