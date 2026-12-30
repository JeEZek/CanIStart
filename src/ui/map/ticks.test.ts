import { expect, test } from 'vitest';
import { createTicks } from './ticks.ts';

const isTicked = (ages: readonly number[]) => ages.map((age) => age >= 0);

test('the ticks come one after the other, also when Kirill does all of it at once', () => {
  const ticks = createTicks(3);
  const wait = (steps: number) => {
    for (let i = 0; i < steps; i++) ticks.step([true, false, true]);
    return isTicked(ticks.ages);
  };
  expect(wait(1)).toEqual([true, false, false]);
  expect(wait(28)).toEqual([true, false, false]);
  expect(wait(3)).toEqual([true, false, true]);
  expect(wait(600)).toEqual([true, false, true]);
  expect(ticks.ages[0]).toBeGreaterThan(10);
});
