import { expect, test } from 'vitest';
import { createTicks, joyAt } from './ticks.ts';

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

test('a drawing lies still before its tick and long after it', () => {
  expect(joyAt(-1)).toEqual({ lift: 0, size: 1, colour: 0, tick: 0, burst: 0 });
  const { lift, size, colour, tick, burst } = joyAt(5);
  expect(lift).toBeCloseTo(0);
  expect(size).toBeCloseTo(1);
  expect([colour, tick, burst]).toEqual([1, 1, 1]);
});

test('first it leaps and gets its colours, and only when it lands it gets its tick', () => {
  const { lift, size, colour, tick } = joyAt(0.45);
  expect(lift).toBeGreaterThan(0.2);
  expect(size).toBeGreaterThan(1.3);
  expect(colour).toBe(1);
  expect(tick).toBe(0);
});
