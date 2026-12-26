import { expect, test } from 'vitest';
import { EMPTY_HANDS, type Grasp, type Grip, handle, stretchOf } from './grab.ts';
import type { Wish } from './input.ts';
import { type Land, STILL, type Walker, walk } from './walk.ts';

const LAND: Land = { heightAt: () => 1, obstacles: [] };
const GRIP: Grip = {
  at: { x: 0, y: 1.8, z: 1 },
  root: { x: 0, y: 3, z: 0 },
  free: 1.5,
  most: 3.5,
};
const NOTHING: Wish = { right: 0, ahead: 0, jump: false };
const HOLD: Wish = { ...NOTHING, grabs: true };
const PULL: Wish = { ...HOLD, ahead: -1 };
const at = (z: number): Walker => ({ ...STILL, y: 1, z, turn: Math.PI });

function play(wish: Wish, steps: number, walker = at(1.6), grasp: Grasp = EMPTY_HANDS) {
  let now = { grasp, walker };
  for (let i = 0; i < steps; i++) {
    const handled = handle(now.grasp, now.walker, wish, GRIP);
    now = { grasp: handled.grasp, walker: walk(handled.walker, handled.wish, LAND) };
  }
  return now;
}

test('far away from orange things space jumps as before', () => {
  const jump: Wish = { ...HOLD, jump: true };
  expect(handle(EMPTY_HANDS, at(6), jump, GRIP).wish).toBe(jump);
  expect(handle(EMPTY_HANDS, at(6), jump, null).wish).toBe(jump);
});

test('near something orange he holds it instead of jumping', () => {
  const { grasp, wish } = handle(EMPTY_HANDS, at(1.6), { ...HOLD, jump: true }, GRIP);
  expect(grasp.isHolding).toBe(true);
  expect(wish.jump).toBe(false);
});

test('without holding it he only looks at it', () => {
  const { grasp } = play(NOTHING, 1);
  expect(grasp.goal).toEqual(GRIP.at);
  expect(grasp.isHolding).toBe(false);
});

test('the farther he runs away with it, the more it stretches', () => {
  const stretched = (wish: Wish, steps: number) => stretchOf(GRIP, play(wish, steps).walker);
  expect(stretched(HOLD, 30)).toBeLessThan(0.1);
  expect(stretched(PULL, 30)).toBeGreaterThan(stretched(PULL, 15) + 0.2);
});

test('letting go he is free at once', () => {
  const { grasp } = play(PULL, 30);
  expect(handle(grasp, at(3), NOTHING, GRIP).grasp.isHolding).toBe(false);
});

test('it comes off: his hands are empty', () => {
  const { grasp, walker } = play(PULL, 40);
  expect(handle(grasp, walker, PULL, null).grasp).toBe(EMPTY_HANDS);
});
