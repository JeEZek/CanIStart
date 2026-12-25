import { expect, test } from 'vitest';
import { STEP_SECONDS, StepCounter } from './steps.ts';

const stepsInOneSecond = (framesPerSecond: number) => {
  const counter = new StepCounter();
  let steps = 0;
  for (let frame = 0; frame < framesPerSecond; frame++) steps += counter.take(1 / framesPerSecond);
  return steps;
};

test.each([30, 60, 90, 120])('a screen with %i frames per second plays the same game', (frames) => {
  expect(stepsInOneSecond(frames)).toBe(60);
});

test('half a step waits for the next frame', () => {
  const counter = new StepCounter();
  expect(counter.take(STEP_SECONDS / 2)).toBe(0);
  expect(counter.share).toBeCloseTo(0.5);
  expect(counter.take(STEP_SECONDS / 2)).toBe(1);
});

test('a first frame that is older than the start plays nothing', () => {
  const counter = new StepCounter();
  expect(counter.take(-0.004)).toBe(0);
  expect(counter.share).toBe(0);
});

test('after a long pause the game does not catch up', () => {
  expect(new StepCounter().take(60)).toBe(6);
});
