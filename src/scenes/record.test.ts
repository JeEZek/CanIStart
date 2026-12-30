import { expect, test } from 'vitest';
import { createRecord } from './record.ts';
import type { Chapter } from './story.ts';

function play(seconds: number, chapter: Chapter = 'runs') {
  const record = createRecord();
  for (let steps = 0; steps < seconds * 60; steps++) record.step({ chapter, steps });
  return record;
}

test('only the time counts in which he searches and repairs', () => {
  const record = play(372);
  for (let steps = 0; steps < 600; steps++) record.step({ chapter: 'asks again', steps });
  expect(record.seconds).toBe(372);
});

test('whoever was helped has no time', () => {
  const record = play(100);
  record.step({ chapter: 'helps', steps: 0 });
  record.step({ chapter: 'returns', steps: 0 });
  expect(record.seconds).toBeNull();
});
