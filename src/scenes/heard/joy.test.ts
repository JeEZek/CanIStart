import { expect, test } from 'vitest';
import { momentOf, namesOf } from '../../../tests/moment.ts';
import { PLACES } from '../places.ts';
import type { Chapter } from '../story.ts';
import { joyOf } from './joy.ts';

const names = Object.keys(PLACES);
const doneUntil = (count: number, chapter: Chapter = 'runs') =>
  momentOf({ done: names.map((_, i) => i < count), story: { chapter, steps: 0 } });

test('nothing as long as nothing new is repaired', () => {
  expect(joyOf(doneUntil(3), doneUntil(3))).toEqual([]);
});

test('first the sign of joy, then the tick on the list, then the note of Kirill', () => {
  const heard = joyOf(doneUntil(1), doneUntil(0));
  expect(namesOf(heard)).toEqual(['repaired', 'tick', 'note']);
  const later = heard.map((noise) => noise.later ?? 0);
  expect(later).toEqual([...later].sort((one, other) => one - other));
});

test('at the fire bell one hears the bell first', () => {
  const laterOf = (name: string) => {
    const i = names.indexOf(name);
    return joyOf(doneUntil(i + 1), doneUntil(i))[0]?.later ?? 0;
  };
  expect(laterOf('alarm')).toBeGreaterThan(1);
  expect(laterOf('hand')).toBeLessThan(0.2);
});

test('when Kirill does the rest only the last one gets everything', () => {
  const { length } = names;
  expect(namesOf(joyOf(doneUntil(4, 'helps'), doneUntil(3)))).toEqual(['repaired']);
  const last = joyOf(doneUntil(length, 'helps'), doneUntil(length - 1));
  expect(namesOf(last)).toEqual(['repaired', 'tick', 'note']);
});
