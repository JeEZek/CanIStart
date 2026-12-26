import { expect, test } from 'vitest';
import { Stopwatch, speedOf } from './speed.ts';

const pictures = (count: number, milliseconds: number) =>
  Array.from({ length: count }, () => milliseconds);

test('when all pictures take the same time, all numbers are the same', () => {
  expect(speedOf(pictures(300, 20))).toEqual({
    pictures: 300,
    average: 50,
    slowestSecond: 50,
    slowestPercent: 50,
    longestStopMs: 20,
  });
});

test('the slowest second is found wherever it begins', () => {
  // One second with 10 pictures. It begins in the middle of a full second.
  const times = [...pictures(75, 20), ...pictures(10, 100), ...pictures(75, 20)];
  expect(speedOf(times).slowestSecond).toBe(10);
  expect(speedOf(times).average).toBe(40);
});

test('one long stop makes its whole second slow', () => {
  const times = [...pictures(100, 10), 500, ...pictures(100, 10)];
  expect(speedOf(times).slowestSecond).toBe(51);
  expect(speedOf(times).longestStopMs).toBe(500);
});

test('the slowest 1 % are the longest pictures, wherever they are', () => {
  const times = pictures(300, 10);
  times[7] = 100;
  times[150] = 200;
  times[290] = 300;
  expect(speedOf(times).slowestPercent).toBe(5);
});

test('less than a second is as slow as its average, and nothing is nothing', () => {
  expect(speedOf(pictures(5, 100)).slowestSecond).toBe(10);
  expect(speedOf([])).toEqual({
    pictures: 0,
    average: 0,
    slowestSecond: 0,
    slowestPercent: 0,
    longestStopMs: 0,
  });
});

test('the stopwatch notes every picture in its part, and a freeze counts too', () => {
  const watch = new Stopwatch();
  watch.take(5000, 'waits');
  watch.take(5020, 'waits');
  watch.take(5040, 'waits');
  watch.take(5090, 'builds');
  watch.take(9090, 'runs');
  watch.take(9100, 'runs');
  const { whole, waits, builds, runs, ends } = watch.speeds;
  expect([whole, waits, builds, runs, ends].map((speed) => speed.pictures)).toEqual([
    5, 2, 1, 2, 0,
  ]);
  expect(builds.longestStopMs).toBe(50);
  expect(whole.longestStopMs).toBe(4000);
});
