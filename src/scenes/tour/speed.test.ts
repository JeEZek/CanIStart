import { expect, test } from 'vitest';
import { Stopwatch } from './speed.ts';

test('the stopwatch notes every picture, and a freeze counts too', () => {
  const watch = new Stopwatch();
  expect(watch.speed).toEqual({ average: 0, longestStopMs: 0 });
  watch.take(5000);
  watch.take(5020);
  watch.take(5040);
  watch.take(9040);
  expect(watch.speed).toEqual({ average: 0.7, longestStopMs: 4000 });
});
