import { expect, test } from 'vitest';
import { STEP_SECONDS } from '../../core/steps.ts';
import { type Land, STILL, standAt, type Walker, walk } from '../../core/walk.ts';
import { FRONT, GUESTS, OBSTACLES } from './layout.ts';
import {
  finish,
  isRepaired,
  type Pizza,
  start,
  step,
  stretch,
  THREADS,
  threadsLeft,
} from './logic.ts';

const at = (x: number, z: number, y = 0): Walker => ({ ...STILL, x, y, z });
const play = (pizza: Pizza, visitor: Walker, steps = 1): Pizza =>
  Array.from({ length: steps }).reduce<Pizza>((now) => step(now, visitor), pizza);
const held = play(start, at(0, 2.1));
const flat: Land = { heightAt: () => 0, obstacles: OBSTACLES };

test('broken: whoever only looks at it changes nothing', () => {
  const later = play(start, at(0, 4), 600);
  expect(later.isHeld).toBe(false);
  expect(threadsLeft(later)).toBe(THREADS);
  expect(isRepaired(later)).toBe(false);
});

test('the slice he touches sticks to him, but never one of the guests', () => {
  expect(held.isHeld).toBe(true);
  expect(held.mine).toBe(FRONT);
  for (let angle = 0; angle < 7; angle += 0.1) {
    const { isHeld, mine } = play(start, at(Math.sin(angle) * 2.1, Math.cos(angle) * 2.1));
    expect(isHeld).toBe(true);
    expect(GUESTS).not.toContain(mine);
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

/** Runs to a place and jumps from time to time. Says how many seconds the repair took. */
function secondsUntilRepaired(from: readonly [number, number], goal: (time: number) => number[]) {
  let visitor = standAt(...from, flat);
  let pizza = start;
  for (let steps = 0; steps < 60 / STEP_SECONDS; steps++) {
    if (isRepaired(pizza)) return steps * STEP_SECONDS;
    const time = steps * STEP_SECONDS;
    const [x = 0, z = 0] = goal(time);
    const right = Math.abs(x - visitor.x) < 0.25 ? 0 : Math.sign(x - visitor.x);
    const ahead = Math.abs(z - visitor.z) < 0.25 ? 0 : -Math.sign(z - visitor.z);
    const long = Math.hypot(right, ahead) || 1;
    const wish = { right: right / long, ahead: ahead / long, jump: steps % 24 === 0 };
    visitor = walk(visitor, wish, flat);
    pizza = step(pizza, visitor);
  }
  return Number.POSITIVE_INFINITY;
}

test('who touches the slice and runs away is done in a few seconds', () => {
  expect(secondsUntilRepaired([0, 6], (time) => [0, time < 1.2 ? 2 : 12])).toBeLessThan(5);
});

test('nobody gets stuck: from every place at the table he gets away in every direction', () => {
  for (let side = 0; side < 16; side++) {
    const turn = (side / 16) * Math.PI * 2;
    const from = [Math.sin(turn) * 5, Math.cos(turn) * 5] as const;
    for (const away of [
      [12, 0.6],
      [-12, 0.6],
      [0.6, 12],
      [0.6, -12],
    ]) {
      const goal = (time: number) => (time < 2 ? [0, 0] : away);
      expect(secondsUntilRepaired(from, goal)).toBeLessThan(8);
    }
  }
});

test('who runs back and forth across it repairs it by chance, from every side', () => {
  for (let side = 0; side < 16; side++) {
    const turn = (side / 16) * Math.PI * 2;
    const from = [Math.sin(turn) * 6, Math.cos(turn) * 6] as const;
    const across = (time: number) => [Math.floor(time / 1.9) % 2 ? 3 : -3, 0];
    const along = (time: number) => [0, Math.floor(time / 1.9) % 2 ? 3 : -3];
    expect(secondsUntilRepaired(from, across)).toBeLessThan(40);
    expect(secondsUntilRepaired(from, along)).toBeLessThan(40);
  }
});

test('finished: from every state all threads tear and the bottle falls, twice is like once', () => {
  for (const pizza of [start, held, play(held, at(0, 4), 50)]) {
    const done = finish(pizza);
    expect(isRepaired(done)).toBe(true);
    expect(threadsLeft(done)).toBe(0);
    expect(done.isHeld).toBe(pizza.isHeld);
    expect(finish(done)).toBe(done);
    const later = play(done, at(0, 9), 300);
    expect(later.bottle.z).toBeGreaterThan(start.bottle.z);
    expect(finish(later)).toBe(later);
  }
});
