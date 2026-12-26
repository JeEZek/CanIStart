import { expect, test } from 'vitest';
import { STILL, type Walker } from '../../core/walk.ts';
import { finish, gripOf, type Hand, isRepaired, start, step } from './logic.ts';
import { EXTRA_FINGERS, HOMES } from './sizes.ts';

const at = (z: number, x = 0): Walker => ({ ...STILL, x, z, turn: Math.PI });
const left = (hand: Hand) => hand.fingers.filter(({ flight }) => !flight).length;

function play(hand: Hand, visitor: Walker, isHeld: boolean, steps: number): Hand {
  let now = hand;
  for (let i = 0; i < steps; i++) now = step(now, visitor, isHeld);
  return now;
}
/** He stands there for a moment, takes it and pulls. */
const pullOff = (hand: Hand) =>
  step(play(step(hand, at(2), false), at(2), true, 20), at(4.5), true);
const air = { ...at(1.5), y: 0.8 };
const jump = (hand: Hand) => step(step(hand, air, false), at(1.5), false);

test('broken: there are three fingers too many', () => {
  expect(left(start)).toBe(EXTRA_FINGERS);
  expect(isRepaired(start)).toBe(false);
});

test('a finger bows to somebody who is near, but it stays where it is', () => {
  const bowed = play(start, at(2), false, 120);
  expect(gripOf(bowed)?.at.y).toBeLessThan(1.1);
  expect(play(start, at(9), false, 120).fingers[1]?.tip.at.y).toBeCloseTo(HOMES[1]?.tip.y ?? 0);
  expect(left(bowed)).toBe(EXTRA_FINGERS);
});

test('standing in front of it or jumping far away changes nothing', () => {
  expect(left(step(start, at(1.5), false))).toBe(EXTRA_FINGERS);
  expect(left(step(start, { ...at(5, 5), y: 0.8 }, false))).toBe(EXTRA_FINGERS);
});

test('being repaired: one jump knocks one finger off, not more', () => {
  expect(left(play(start, air, false, 2))).toBe(EXTRA_FINGERS - 1);
  expect(left(jump(jump(start)))).toBe(EXTRA_FINGERS - 2);
});

test('being repaired: pulled a little it holds, pulled far one finger comes off, not more', () => {
  const pulled = play(start, at(3), true, 60);
  expect(left(pulled)).toBe(EXTRA_FINGERS);
  expect(pulled.lean.at.z).toBeGreaterThan(0.03);
  const off = pullOff(start);
  expect(left(off)).toBe(EXTRA_FINGERS - 1);
  expect(left(step(off, at(4.5), false))).toBe(EXTRA_FINGERS - 1);
});

test('let go, it snaps past its place and calms down there', () => {
  let hand = play(start, at(3.5), true, 60);
  const home = HOMES[1]?.tip ?? { z: 0 };
  let least = Number.POSITIVE_INFINITY;
  for (let i = 0; i < 240; i++) {
    hand = step(hand, at(9), false);
    least = Math.min(least, hand.fingers[1]?.tip.at.z ?? 0);
  }
  expect(least).toBeLessThan(home.z - 0.2);
  expect(hand.fingers[1]?.tip.at.z).toBeCloseTo(home.z, 2);
});

test('repaired: after three fingers there is nothing left to grab', () => {
  const repaired = pullOff(pullOff(pullOff(start)));
  expect(isRepaired(repaired)).toBe(true);
  expect(left(jump(repaired))).toBe(0);
  expect(gripOf(step(repaired, at(2), false))).toBeNull();
});

test('finished: from the start or in the middle all extra fingers are gone, twice is like once', () => {
  for (const hand of [start, play(start, at(3), true, 30), pullOff(start)]) {
    const done = finish(hand);
    expect(isRepaired(done)).toBe(true);
    expect(finish(done)).toBe(done);
    expect(left(jump(done))).toBe(0);
  }
});
