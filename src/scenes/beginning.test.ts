import { expect, test } from 'vitest';
import { NO_WISH } from '../core/input.ts';
import { SLAP_SECONDS } from '../ui/slap.ts';
import { THINGS_AT } from '../world/building/arrow.ts';
import { LONG, RUNS_AT } from '../world/building/clock.ts';
import { clockAt, hurry } from './beginning.ts';
import { isListOpen } from './checks.ts';
import { ROOM } from './places.ts';
import { beginning, isOpening, type Story, sayYes, sinceYes, tell } from './story.ts';

/** Every step from the first question until he has run for two seconds. */
const steps: Story[] = [beginning, sayYes(beginning)];
for (let last = steps[1]; last && sinceYes(last) < RUNS_AT + 2; steps.push(last))
  last = tell(last, { done: 0, all: 8 });

test('whoever holds a key to run sees the building three times as fast, and nothing else', () => {
  for (const story of steps) {
    const isFilm = story.chapter === 'builds' || story.chapter === 'shows';
    expect(hurry(story, { ...NO_WISH, ahead: 1 })).toBe(isFilm ? 3 : 1);
    expect(hurry(story, { ...NO_WISH, right: -1 })).toBe(isFilm ? 3 : 1);
    expect(hurry(story, NO_WISH)).toBe(1);
  }
});

test('the world is always built from the beginning, also when the finished one has been rehearsed', () => {
  for (const story of steps.filter(isOpening))
    expect(clockAt(story, 0, RUNS_AT)).toBe(sinceYes(story));
});

test('no later chapter builds the world again', () => {
  for (const chapter of ['runs', 'throws back', 'copies', 'is over'] as const)
    expect(clockAt({ chapter, steps: 0 }, 0, RUNS_AT + 60)).toBe(RUNS_AT + 60);
});

test('the list opens when the note of Kirill lies in its corner, before anybody may run', () => {
  const opens = steps.find(isListOpen);
  expect(opens?.chapter).toBe('shows');
  expect(opens && sinceYes(opens)).toBeGreaterThan(LONG.builds + SLAP_SECONDS);
  const later = steps.slice(steps.findIndex(isListOpen));
  expect(later.every(isListOpen)).toBe(true);
});

test('the arrow stops at every broken thing', () => {
  // Whoever moves a thing also has to tell the arrow.
  for (const { x, z } of ROOM)
    expect(
      THINGS_AT.some((at) => at.x === x && at.z === z),
      `${x}, ${z}`,
    ).toBe(true);
});
