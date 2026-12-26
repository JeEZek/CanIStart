import { expect, test } from 'vitest';
import { STILL, type Walker } from '../../core/walk.ts';
import {
  FAMILY,
  type Facade,
  FOLDED,
  FULL,
  finish,
  foldsOf,
  fromHouse,
  isRepaired,
  start,
  step,
} from './logic.ts';

const at = (x: number, deep: number): Walker => ({ ...STILL, ...fromHouse({ x, deep }) });
const farAway = at(0, 12);

const play = (facade: Facade, visitor: Walker, steps = 1): Facade =>
  Array.from({ length: steps }).reduce<Facade>((now) => step(now, visitor), facade);

/** He runs straight away from the front with the edge in his hands. */
function pull(facade: Facade, from: number, to: number): Facade {
  let now = facade;
  for (let deep = from; deep < to; deep += 0.05) now = step(now, at(0.5, deep));
  return now;
}

test('broken: the house stays folded and the family sits in the rain', () => {
  const later = play(start, farAway, 300);
  expect(later.depth).toBe(FOLDED);
  expect(later.dry).toBe(0);
  expect(isRepaired(later)).toBe(false);
});

test('being repaired: the first touch sticks, running away pulls fold after fold', () => {
  const touched = step(start, at(0.5, 0.8));
  expect(touched.hold).not.toBeNull();
  const half = pull(touched, 0.8, 2.6);
  expect(foldsOf(half.depth)).toBeGreaterThanOrEqual(2);
  expect(half.dry).toBe(1);
  expect(isRepaired(half)).toBe(false);
});

test('without him it slides back only to the last fold, and pressing never folds it', () => {
  const half = pull(start, 0.8, 2.6);
  const left = play(half, farAway, 600);
  expect(left.hold).toBeNull();
  expect(foldsOf(left.depth)).toBeGreaterThanOrEqual(foldsOf(half.depth));
  expect(half.depth - left.depth).toBeLessThan(0.7);
  expect(play(half, at(0.5, half.depth - 0.3), 300).depth).toBeGreaterThanOrEqual(half.depth);
});

test('repaired: it opens by itself, everybody is dry, and it stays so', () => {
  const whole = pull(pull(start, 0.8, 2.6), 2.4, 4.8);
  expect(isRepaired(whole)).toBe(true);
  expect(whole.dry).toBe(FAMILY.length);
  const later = play(whole, at(0.5, 0.8), 600);
  expect(later.depth).toBeCloseTo(FULL);
  expect(isRepaired(later)).toBe(true);
});

test('finished: from every state it unfolds from where it is, twice is like once', () => {
  for (const facade of [start, step(start, at(0.5, 0.8)), pull(start, 0.8, 2.6)]) {
    const done = finish(facade);
    expect(isRepaired(done)).toBe(true);
    expect(done.depth).toBe(facade.depth);
    expect(done.hold).toBeNull();
    expect(done.dry).toBe(FAMILY.length);
    expect(finish(done)).toBe(done);
    expect(play(done, farAway, 60).depth).toBeCloseTo(FULL, 1);
  }
});
