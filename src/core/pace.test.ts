import { expect, test } from 'vitest';
import { LOOKS, Pace } from './pace.ts';

/** Watches for a while. `costs` says how long one picture takes in each look. */
function watch(pace: Pace, costs: readonly number[], pictures = 600): number {
  let look = LOOKS.indexOf(pace.take(costs[0] ?? 0));
  for (let i = 1; i < pictures; i++) look = LOOKS.indexOf(pace.take(costs[look] ?? 0));
  return look;
}

test('a fast computer keeps all the beauty', () => {
  expect(watch(new Pace(), [16.7, 16.7, 16.7, 16.7])).toBe(0);
});

test('a slow one gets a simpler picture, but not simpler than it needs', () => {
  expect(watch(new Pace(), [48, 31, 17, 12])).toBe(2);
  expect(watch(new Pace(), [120, 90, 70, 40])).toBe(3);
});

test('it becomes simpler later too, when there is more to see', () => {
  const pace = new Pace();
  expect(watch(pace, [18, 12, 10, 8])).toBe(0);
  expect(watch(pace, [30, 17, 14, 10])).toBe(1);
});

test('if a simpler picture does not help, the beautiful one comes back and stays', () => {
  const pace = new Pace();
  expect(watch(pace, [33.3, 33.3, 33.3, 33.3])).toBe(0);
  expect(watch(pace, [40, 20, 10, 5])).toBe(0);
});

test('pauses and single slow pictures say nothing', () => {
  const pace = new Pace();
  for (let i = 0; i < 400; i++) expect(pace.take(i % 3 ? 16 : 900)).toBe(LOOKS[0]);
  for (let i = 0; i < 400; i++) expect(pace.take(i % 4 ? 16 : 60)).toBe(LOOKS[0]);
});
