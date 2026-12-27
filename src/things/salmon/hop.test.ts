import { expect, test } from 'vitest';
import type { Fish } from './fish.ts';
import { hopOf } from './hop.ts';
import { FISH, finish, start } from './logic.ts';

const MINUTE = 60 * 60;
const [piece] = start.fish;
const swimming = (landed: number, more: Partial<Fish> = {}): Fish => {
  if (!piece) throw new Error('nobody swims');
  return { ...piece, isAlive: true, landed, ...more };
};
const isInTheAir = (fish: Fish, i = 0) => hopOf(fish, i, 0).part !== null;
const minute = Array.from({ length: MINUTE }, (_, landed) => landed);

test('a piece of salmon never jumps by itself', () => {
  expect(minute.some((landed) => isInTheAir(swimming(landed, { isAlive: false })))).toBe(false);
});

test('a living fish first swims a little and then jumps again and again', () => {
  expect(isInTheAir(swimming(0))).toBe(false);
  const starts = minute.filter(
    (landed) => !isInTheAir(swimming(landed - 1)) && isInTheAir(swimming(landed)),
  );
  expect(starts.length).toBeGreaterThan(5);
});

test('it does not hop while it is in the air anyway', () => {
  const { fish } = finish(start);
  const leap = fish[0]?.leap ?? null;
  expect(minute.some((landed) => isInTheAir(swimming(landed, { leap })))).toBe(false);
});

test('never more than one of them is in the air, so everybody sees each jump', () => {
  const together = minute.map(
    (landed) =>
      Array.from({ length: FISH }, (_, i) => i).filter((i) => isInTheAir(swimming(landed), i))
        .length,
  );
  expect(Math.max(...together)).toBe(1);
});

test('the water splashes when it leaves and when it comes back', () => {
  const splashes = minute.filter((landed) => hopOf(swimming(landed), 0, 0).sinceWater === 0);
  const [, leaves = 0, returns = 0] = splashes;
  expect(isInTheAir(swimming(leaves))).toBe(true);
  expect(isInTheAir(swimming(returns))).toBe(false);
  expect(isInTheAir(swimming(returns - 1))).toBe(true);
});
