import { expect, test } from 'vitest';
import { STILL, type Walker } from '../../core/walk.ts';
import { FAMILY, FOLDED, FULL, fromHouse } from './frame.ts';
import { type Facade, finish, foldsOf, isRepaired, start, step } from './logic.ts';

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

test('running into the front only makes it sway, standing there does not', () => {
  const front = at(0.5, -0.6);
  expect(play(start, front, 60).depth).toBe(FOLDED);
  const bumped = play(start, { ...front, speedX: 5 }, 5);
  expect(bumped.lean).toBeGreaterThan(0.01);
  const later = play(bumped, { ...front, speedX: 5 }, 300);
  expect(later.depth).toBe(FOLDED);
  expect(Math.abs(later.lean)).toBeLessThan(0.001);
});

test('whoever stumbles over the table changes nothing', () => {
  expect(play(start, at(1.1, 3), 300).depth).toBe(FOLDED);
});

test('being repaired: the first touch sticks, running away pulls fold after fold', () => {
  const touched = step(start, at(0.5, 0.8));
  expect(touched.hold).not.toBeNull();
  expect(touched.isTouched).toBe(true);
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

test('walls and roof go up when somebody is inside, and come down behind him', () => {
  const whole = play(pull(start, 0.8, 4.8), farAway, 200);
  expect(whole.lift).toBeLessThan(0.01);
  const visited = play(whole, at(1.4, 2), 60);
  expect(visited.lift).toBeGreaterThan(0.9);
  expect(play(visited, farAway, 120).lift).toBeLessThan(0.01);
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
