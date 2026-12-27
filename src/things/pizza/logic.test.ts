import { expect, test } from 'vitest';
import { STILL, type Walker } from '../../core/walk.ts';
import { angleOf, FRONT, SLICES } from './layout.ts';
import { isRepaired, type Pizza, start, step, stretch, THREADS, threadsLeft } from './logic.ts';

const at = (x: number, z: number, y = 0): Walker => ({ ...STILL, x, y, z });
const play = (pizza: Pizza, visitor: Walker, steps = 1): Pizza =>
  Array.from({ length: steps }).reduce<Pizza>((now) => step(now, visitor), pizza);
const held = play(start, at(0, 2.1));

test('broken: whoever only looks at it changes nothing', () => {
  const later = play(start, at(0, 4), 600);
  expect(later.isHeld).toBe(false);
  expect(threadsLeft(later)).toBe(THREADS);
  expect(isRepaired(later)).toBe(false);
});

test('the slice he touches sticks to him, from every side', () => {
  expect(held.isHeld).toBe(true);
  expect(held.mine).toBe(FRONT);
  for (let slice = 0; slice < SLICES; slice++) {
    const angle = angleOf(slice);
    const { isHeld, mine } = play(start, at(Math.sin(angle) * 2.1, Math.cos(angle) * 2.1));
    expect(isHeld).toBe(true);
    expect(mine).toBe(slice);
  }
});

test('standing at the table does not tear anything', () => {
  const later = play(held, at(0, 2.1), 600);
  expect(stretch(later)).toBe(0);
  expect(threadsLeft(later)).toBe(THREADS);
});

test('being repaired: the threads tear one after the other, faster when he is far', () => {
  let pizza = held;
  let before = THREADS;
  for (let steps = 0; !isRepaired(pizza); steps++) {
    pizza = play(pizza, at(0, 4));
    const left = threadsLeft(pizza);
    expect(before - left).toBeLessThanOrEqual(1);
    before = left;
    expect(steps).toBeLessThan(120);
  }
  expect(play(held, at(0, 5), 20).worn).toBeGreaterThan(play(held, at(0, 3), 20).worn);
});

test('who comes back in the middle keeps his slice and what he has torn', () => {
  const half = play(held, at(0, 4), 50);
  const back = play(half, at(0, 2.1), 300);
  expect(back.isHeld).toBe(true);
  expect(back.worn).toBeCloseTo(half.worn, 5);
});

test('repaired: it stays so, and the bottle rolls and can be kicked but not lost', () => {
  const done = play(held, at(0, 6), 60);
  expect(isRepaired(done)).toBe(true);
  const later = play(done, at(0, 2.1), 300);
  expect(isRepaired(later)).toBe(true);
  expect(later.bottle.z).toBeGreaterThan(start.bottle.z);
  const kicked = play(later, at(2.5, later.bottle.z + 0.3), 5);
  expect(kicked.bottle.z).toBeLessThan(later.bottle.z);
  expect(play(later, at(2.5, 2), 600).bottle.z).toBeLessThan(5);
});
