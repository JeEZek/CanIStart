import { expect, test } from 'vitest';
import {
  askHelp,
  beginning,
  calledPart,
  callKirill,
  goAstray,
  hurry,
  isBuilt,
  isFilm,
  isFree,
  lookAround,
  offersHelp,
  putAway,
  type Story,
  sayNotYet,
  sayYes,
  secondsOf,
  sinceYes,
  tell,
} from './story.ts';

const progress = (done: number) => ({ done, all: 8 });

function wait(story: Story, seconds: number, done = 0): Story {
  for (let i = 0; i < seconds * 60; i++) story = tell(story, progress(done));
  return story;
}

const running = wait(sayYes(beginning), 18);
const boasting = wait(running, 12, 8);

test('nothing happens until somebody says yes', () => {
  const story = wait(beginning, 60);
  expect(story.chapter).toBe('asks');
  expect(isBuilt(story)).toBe(false);
  expect(sinceYes(story)).toBe(0);
});

test('after the yes the robot begins at once and builds the world in ten seconds', () => {
  const story = sayYes(beginning);
  expect(wait(story, 1).chapter).toBe('builds');
  expect(wait(story, 9).chapter).toBe('builds');
  expect(isBuilt(wait(story, 9))).toBe(false);
  const shown = wait(story, 11);
  expect(shown.chapter).toBe('shows');
  expect(isBuilt(shown)).toBe(true);
  expect(isFilm(shown)).toBe(true);
  expect(isFree(shown)).toBe(false);
  expect(isFree(running)).toBe(true);
  expect(isFilm(running)).toBe(false);
});

test('the seconds since the yes go on through the building and the flight to the visitor', () => {
  let story = sayYes(beginning);
  let before = -1;
  while (story.chapter !== 'runs' || story.steps < 60) {
    const now = sinceYes(story);
    expect(now).toBeGreaterThanOrEqual(before);
    expect(now - before).toBeLessThan(1.01);
    before = now;
    story = tell(story, progress(0));
  }
  expect(before).toBeGreaterThan(14);
});

test('the robot comes back only when everything is checked, and first the last repair is enjoyed', () => {
  expect(wait(running, 60, 7).chapter).toBe('runs');
  const happy = wait(running, 1, 8);
  expect(happy.chapter).toBe('enjoys');
  expect(isFree(happy)).toBe(true);
  const copying = wait(happy, 2, 8);
  expect(copying.chapter).toBe('copies');
  expect(isFree(copying)).toBe(false);
  expect(wait(copying, 6.5, 8).chapter).toBe('returns');
  expect(boasting.chapter).toBe('boasts');
});

test('whoever presses space sees the worlds come faster, and nothing else', () => {
  const copying = wait(running, 3, 8);
  const hurried = hurry(copying);
  expect(secondsOf(wait(hurried, 1, 8)) - secondsOf(hurried)).toBeCloseTo(3);
  expect(wait(hurried, 2.2, 8).chapter).toBe('returns');
  expect(wait(copying, 2.2, 8).chapter).toBe('copies');
  // He hears the question as slowly as everybody.
  const [back, usual] = [hurried, copying].map((story) => {
    while (story.chapter === 'copies') story = wait(story, 1 / 60, 8);
    return wait(story, 0.5, 8);
  });
  expect(back).toEqual(usual);
  for (const story of [running, boasting]) expect(hurry(story)).toBe(story);
});

test('whoever is tired after three repairs may leave the rest to Kirill, and comes to the same end', () => {
  expect(offersHelp(running, progress(2))).toBe(false);
  expect(askHelp(running, progress(2))).toBe(running);
  expect(offersHelp(running, progress(3))).toBe(true);
  const helped = askHelp(running, progress(3));
  expect(helped.chapter).toBe('helps');
  expect(wait(helped, 15, 8).chapter).toBe('boasts');
  expect(offersHelp(running, progress(8))).toBe(false);
});

test('whoever looks around first gets 99 more and only one answer', () => {
  const more = lookAround(boasting);
  expect(more.chapter).toBe('makes more');
  const begging = wait(more, 3.3, 8);
  expect(begging.chapter).toBe('begs');
  expect(lookAround(begging)).toBe(begging);
  expect(wait(begging, 60, 8).chapter).toBe('begs');
});

test('the last note flies for a moment, and when he has read it he may run around', () => {
  for (const story of [boasting, wait(lookAround(boasting), 5, 8)]) {
    const calling = callKirill(story);
    expect(isFree(calling)).toBe(false);
    expect(calledPart(calling)).toBe(0);
    expect(calledPart(wait(calling, 1, 8))).toBeLessThan(0.5);
    const lying = wait(calling, 60, 8);
    expect(calledPart(lying)).toBe(1);
    const over = putAway(lying);
    expect(isFree(over)).toBe(true);
    expect(calledPart(over)).toBe(0);
    expect(wait(over, 60, 8).chapter).toBe('is over');
  }
  expect(callKirill(running)).toBe(running);
  expect(putAway(boasting)).toBe(boasting);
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

test('whoever runs away after the end does not hear the end again', () => {
  const begging = wait(lookAround(boasting), 5, 8);
  for (const story of [begging, putAway(callKirill(boasting))])
    expect(wait(sayNotYet(goAstray(story)), 60, 8).chapter).toBe('is over');
  expect(goAstray(boasting)).toBe(boasting);
});

test('whoever is away while the last thing gets repaired by itself still sees the end', () => {
  const asked = wait(goAstray(running), 5, 8);
  expect(asked.chapter).toBe('asks again');
  expect(wait(sayNotYet(asked), 2, 8).chapter).toBe('enjoys');
});
