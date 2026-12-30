import { expect, test } from 'vitest';
import { namesOf } from '../../../tests/moment.ts';
import type { Noise } from '../../shared/noise.ts';
import type { Chapter } from '../story.ts';
import { endingOf } from './ending.ts';

/** Everything that one hears of a chapter in its first seconds. */
function hear(chapter: Chapter, seconds: number): readonly Noise[] {
  const heard: Noise[] = [];
  let before: Parameters<typeof endingOf>[0] = { chapter: 'asks', steps: 0 };
  for (let steps = 0; steps < seconds * 60; steps++) {
    const now = { chapter, steps };
    heard.push(...endingOf(now, before));
    before = now;
  }
  return heard;
}

test('while he runs around the story is silent', () => {
  expect(hear('runs', 60)).toEqual([]);
});

test('the arrow chooses our world, and the first copies are stamped one by one', () => {
  const heard = hear('copies', 6.6);
  expect(namesOf(heard).slice(0, 5)).toEqual(['click', 'line', 'click', 'click', 'stamp']);
  const stamps = heard.filter(({ name }) => name === 'stamp');
  expect(stamps.filter(({ loud }) => loud === undefined)).toHaveLength(6);
  // Nobody can hear 99 of them.
  expect(stamps.length).toBeGreaterThan(12);
  expect(stamps.length).toBeLessThan(30);
  const heights = stamps.map(({ pitch }) => pitch ?? 0);
  expect(heights).toEqual([...heights].sort((one, other) => one - other));
});

test('his card comes, the robot comes up, and at last the note flies to us and unfolds', () => {
  expect(namesOf(hear('enjoys', 2.5))).toEqual(['card']);
  expect(namesOf(hear('returns', 0.7))).toEqual(['robot-rises']);
  expect(namesOf(hear('makes more', 3.2))).toContain('robot-sinks');
  expect(namesOf(hear('calls', 2.7))).toEqual(['plane', 'note', 'note', 'card']);
});

test('the robot leaps after somebody who has run away, and throws him back', () => {
  expect(namesOf(hear('asks again', 5))).toEqual(['jump', 'robot-lands']);
  expect(namesOf(hear('throws back', 1.7))).toEqual(['spring', 'carried', 'bottom']);
});

test('what begins with a chapter is only heard once', () => {
  expect(namesOf(hear('helps', 7))).toEqual(['flies-off']);
});
