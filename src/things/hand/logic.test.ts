import { expect, test } from 'vitest';
import { STILL, type Walker } from '../../core/walk.ts';
import { finish, gripOf, type Hand, isRepaired, start, step } from './logic.ts';
import { EXTRA_FINGERS, HOMES } from './sizes.ts';

const at = (x: number, y: number, z: number): Walker => ({ ...STILL, x, y, z });
const ground = at(0, 0, 1.5);
const air = at(0, 0.8, 1.5);
const jump = (hand: Hand) => step(step(hand, air), ground);
const left = (hand: Hand) => hand.fingers.filter(({ flight }) => !flight).length;

test('broken: there are three fingers too many', () => {
  expect(left(start)).toBe(EXTRA_FINGERS);
  expect(isRepaired(start)).toBe(false);
});

test('standing in front of it or jumping far away changes nothing', () => {
  expect(left(step(start, ground))).toBe(EXTRA_FINGERS);
  expect(left(step(start, at(5, 0.8, 5)))).toBe(EXTRA_FINGERS);
});

test('a finger bows to somebody who is near, but it stays where it is', () => {
  const wait = (z: number) => {
    let hand = start;
    for (let i = 0; i < 120; i++) hand = step(hand, at(0, 0, z));
    return hand;
  };
  const bowed = wait(2);
  expect(gripOf(bowed)?.at.y).toBeLessThan(1.1);
  expect(wait(9).fingers[1]?.tip.at.y).toBeCloseTo(HOMES[1]?.tip.y ?? 0);
  expect(left(bowed)).toBe(EXTRA_FINGERS);
});

test('being repaired: one jump knocks one finger off, not more', () => {
  const once = step(step(start, air), air);
  expect(left(once)).toBe(EXTRA_FINGERS - 1);
  expect(left(jump(jump(start)))).toBe(EXTRA_FINGERS - 2);
});

test('repaired: five fingers stay, whatever happens', () => {
  const repaired = jump(jump(jump(start)));
  expect(isRepaired(repaired)).toBe(true);
  expect(left(jump(repaired))).toBe(0);
  expect(gripOf(repaired)).toBeNull();
});

test('finished: from the start or in the middle all extra fingers are gone, twice is like once', () => {
  for (const hand of [start, step(start, air), jump(jump(start))]) {
    const done = finish(hand);
    expect(isRepaired(done)).toBe(true);
    expect(finish(done)).toBe(done);
    expect(left(jump(done))).toBe(0);
  }
});
