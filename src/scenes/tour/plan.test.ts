import { expect, test } from 'vitest';
import { standAt, type Walker, walk } from '../../core/walk.ts';
import * as tale from '../story.ts';
import { createPlan } from './plan.ts';

const LAND = { heightAt: () => 0, obstacles: [] };
const TRAIL = [
  { x: 0, z: 0 },
  { x: 0, z: -30 },
];
const LONGEST = 100 * 60;

/** Plays the story without a picture until the tour is over. */
function play(stopsAt: tale.Chapter | null = null) {
  const plan = createPlan(TRAIL);
  const chapters: string[] = [];
  const parts: string[] = [];
  let story = tale.beginning;
  let walker: Walker = standAt(0, 0, LAND);
  let done = 0;
  const hands = {
    start: () => {
      story = tale.sayYes(story);
    },
    askHelp: () => {
      story = tale.askHelp(story, { done, all: 8 });
    },
    repair: () => {
      done++;
    },
  };
  for (let step = 0; step < LONGEST && !plan.isOver; step++) {
    story = tale.tell(story, { done, all: 8 });
    if (chapters.at(-1) !== story.chapter) chapters.push(story.chapter);
    const wish = plan.step(story, walker, hands);
    if (wish && tale.isFree(story)) walker = walk(walker, wish, LAND);
    if (parts.at(-1) !== plan.part) parts.push(plan.part);
    if (story.chapter === stopsAt) plan.stop();
  }
  return { plan, chapters, parts, walker, done, hands, story };
}

test('the tour goes through the whole story by itself, until the other worlds stand there', () => {
  const { plan, chapters, parts, walker, done } = play();
  expect(plan.isOver).toBe(true);
  expect(chapters).toEqual([
    'asks',
    'builds',
    'shows',
    'runs',
    'helps',
    'copies',
    'returns',
    'boasts',
  ]);
  expect(parts).toEqual(['waits', 'builds', 'runs', 'ends']);
  expect(walker.z).toBeLessThan(-28);
  expect(done).toBe(3);
});

test('after a stop the person plays himself, and the tour does nothing any more', () => {
  const { plan, story, walker, hands, done } = play('runs');
  for (let step = 0; step < LONGEST; step++) expect(plan.step(story, walker, hands)).toBeNull();
  expect(done).toBe(0);
});
