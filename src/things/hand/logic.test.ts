import { expect, test } from 'vitest';
import { STILL, type Walker } from '../../core/walk.ts';
import { finish, type Hand, isRepaired, start, touch } from './logic.ts';
import { EXTRA_FINGERS } from './sizes.ts';

const at = (x: number, y: number, z: number): Walker => ({ ...STILL, x, y, z });
const ground = at(0, 0, 1.5);
const air = at(0, 0.8, 1.5);
const jump = (hand: Hand) => touch(touch(hand, air), ground);

test('broken: there are three fingers too many', () => {
  expect(start.extraFingers).toBe(3);
  expect(isRepaired(start)).toBe(false);
});

test('standing in front of it or jumping far away changes nothing', () => {
  expect(touch(start, ground)).toBe(start);
  expect(touch(start, at(5, 0.8, 5))).toBe(start);
});

test('being repaired: one jump knocks one finger off, not more', () => {
  const once = touch(touch(start, air), air);
  expect(once.extraFingers).toBe(EXTRA_FINGERS - 1);
  expect(jump(jump(start)).extraFingers).toBe(EXTRA_FINGERS - 2);
});

test('repaired: five fingers stay, whatever happens', () => {
  const repaired = jump(jump(jump(start)));
  expect(isRepaired(repaired)).toBe(true);
  expect(jump(repaired).extraFingers).toBe(0);
});

test('finished: from the start or in the middle all extra fingers are gone, twice is like once', () => {
  for (const hand of [start, touch(start, air), jump(jump(start))]) {
    const done = finish(hand);
    expect(isRepaired(done)).toBe(true);
    expect(finish(done)).toBe(done);
    expect(jump(done).extraFingers).toBe(0);
  }
});
