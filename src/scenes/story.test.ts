import { expect, test } from 'vitest';
import { beginning, isFree, type Story, sayYes, tell } from './story.ts';

function wait(story: Story, seconds: number): Story {
  for (let i = 0; i < seconds * 60; i++) story = tell(story);
  return story;
}

test('nothing happens until somebody says yes', () => {
  const story = wait(beginning, 60);
  expect(story.chapter).toBe('asks');
  expect(isFree(story)).toBe(false);
});

test('after the yes the visitor may run', () => {
  const story = sayYes(wait(beginning, 5));
  expect(isFree(story)).toBe(true);
  expect(sayYes(wait(story, 5)).steps).toBe(300);
});
