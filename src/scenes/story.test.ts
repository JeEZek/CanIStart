import { expect, test } from 'vitest';
import {
  beginning,
  builtPart,
  goAstray,
  isFree,
  type Story,
  sayNotYet,
  sayYes,
  tell,
} from './story.ts';

function wait(story: Story, seconds: number): Story {
  for (let i = 0; i < seconds * 60; i++) story = tell(story);
  return story;
}

const running = wait(sayYes(beginning), 18);

test('nothing happens until somebody says yes', () => {
  const story = wait(beginning, 60);
  expect(story.chapter).toBe('asks');
  expect(builtPart(story)).toBe(0);
});

test('after the yes he turns around, and nothing is built while everybody reads the note', () => {
  const story = wait(sayYes(beginning), 2);
  expect(story.chapter).toBe('turns');
  expect(builtPart(story)).toBe(0);
});

test('then the world is built in ten seconds', () => {
  const story = wait(sayYes(beginning), 2.8);
  expect(wait(story, 9).chapter).toBe('builds');
  expect(builtPart(wait(story, 5))).toBeCloseTo(0.5, 1);
  expect(wait(story, 11).chapter).toBe('shows');
  expect(builtPart(wait(story, 11))).toBe(1);
  expect(isFree(running)).toBe(true);
});

test('the robot comes after somebody who runs away, and brings him back to his work', () => {
  const asking = goAstray(running);
  expect(asking.chapter).toBe('asks again');
  expect(isFree(asking)).toBe(false);
  expect(wait(asking, 60).chapter).toBe('asks again');
  const thrown = sayNotYet(asking);
  expect(isFree(thrown)).toBe(false);
  expect(wait(thrown, 3).chapter).toBe('runs');
  expect(sayNotYet(running)).toBe(running);
});
