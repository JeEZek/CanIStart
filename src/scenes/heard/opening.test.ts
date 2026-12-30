import { expect, test } from 'vitest';
import { namesOf } from '../../../tests/moment.ts';
import type { Noise } from '../../shared/noise.ts';
import { START } from '../../world/map.ts';
import { beginning, type Story, sayYes, tell } from '../story.ts';
import { createOpening } from './opening.ts';

const TREES = Array.from({ length: 600 }, (_, i) => ({ x: (i % 20) * 4 - 38, z: i / 9 - 33 }));

/** Everything that one hears until he has run for a second. The story goes on `pace` times as fast as usual. */
function watch(from: Story, opening = createOpening(TREES), pace = 1): readonly Noise[] {
  const heard: Noise[] = [];
  let story = from;
  while (story.chapter !== 'runs' || story.steps < 60) {
    for (let i = 0; i < pace; i++) story = tell(story, { done: 0, all: 8 });
    heard.push(...opening(story));
  }
  return heard;
}
const countOf = (heard: readonly Noise[], name: Noise['name']) =>
  namesOf(heard).filter((one) => one === name).length;

test('nothing is heard before the yes', () => {
  expect(createOpening(TREES)(beginning)).toEqual([]);
});

test('one hears every part of the building, from the first line to the feet of the visitor', () => {
  const heard = watch(sayYes(beginning));
  const names = [...new Set(namesOf(heard))];
  expect(names.slice(0, 5)).toEqual(['line', 'click', 'unroll', 'lake', 'tree']);
  expect(names).toContain('house');
  expect(names).toContain('thing');
  expect(names.at(-1)).toBe('bottom');
  expect(countOf(heard, 'slap')).toBe(1);
});

test('of all the trees one only hears so many that each of them is a bubble of its own', () => {
  const heard = watch(sayYes(beginning));
  expect(countOf(heard, 'tree')).toBeGreaterThan(8);
  expect(countOf(heard, 'tree')).toBeLessThan(15);
  for (const { at } of heard) if (at) expect(Math.abs(at.x - START.x)).toBeLessThanOrEqual(5);
});

test('whoever is in a hurry misses nothing, and nobody hears it a second time', () => {
  const opening = createOpening(TREES);
  expect(namesOf(watch(sayYes(beginning), opening, 3))).toEqual(namesOf(watch(sayYes(beginning))));
  // The robot has thrown him back, so his chapter begins again.
  expect(watch({ chapter: 'throws back', steps: 0 }, opening)).toEqual([]);
});
