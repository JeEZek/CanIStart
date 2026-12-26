import { expect, test } from 'vitest';
import { EMPTY_HANDS, type Grasp, type Grip, handle } from './grab.ts';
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
const HOLD: Wish = { ...NOTHING, grabs: 'near' };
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

test('from a few steps away space makes him go there and take it, not jump', () => {
  expect(handle(EMPTY_HANDS, at(4.6), { ...HOLD, jump: true }, GRIP).wish.jump).toBe(false);
  expect(play(HOLD, 80, at(4.6)).grasp.isHolding).toBe(true);
});

test('without holding it he only looks at it', () => {
  const { grasp } = play(NOTHING, 1);
  expect(grasp.goal).toEqual(GRIP.at);
  expect(grasp.isHolding).toBe(false);
});

test('the farther he pulls, the slower he gets on', () => {
  const early = play(PULL, 20);
  const late = play(PULL, 20, at(3.2), early.grasp);
  expect(early.walker.z - 1.6).toBeGreaterThan((late.walker.z - 3.2) * 1.5);
  expect(late.walker.z).toBeGreaterThan(3.2);
});

test('holding without running he is pulled back softly', () => {
  const { grasp } = play(PULL, 1);
  expect(play(HOLD, 60, at(3), grasp).walker.z).toBeLessThan(2.7);
});

test('letting go he is free at once', () => {
  const { grasp } = play(PULL, 30);
  expect(handle(grasp, at(3), NOTHING, GRIP).grasp.isHolding).toBe(false);
});

test('it comes off: he falls over backwards, sits, and gets up again', () => {
  const { grasp, walker } = play(PULL, 40);
  const fallen = handle(grasp, walker, PULL, null);
  expect(fallen.walker.rise).toBeGreaterThan(0);
  expect(fallen.walker.speedZ).toBeGreaterThan(0);
  expect(play(PULL, 30, at(6), fallen.grasp).grasp.fallen).toBeGreaterThan(0);
  expect(play(PULL, 60, at(6), fallen.grasp).grasp.fallen).toBe(0);
  expect(play(NOTHING, 90, at(6), fallen.grasp).grasp.fallen).toBe(0);
});

test('something soft only leaves his hands, he stays on his feet', () => {
  const soft = { ...GRIP, isSoft: true };
  const { grasp } = handle(EMPTY_HANDS, at(1.6), PULL, soft);
  const { grasp: after, walker } = handle(grasp, at(3), PULL, null);
  expect(after).toBe(EMPTY_HANDS);
  expect(walker.rise).toBe(0);
});

test('somebody presses on it from far away: he runs there and takes it', () => {
  expect(play({ ...NOTHING, grabs: 'far' }, 150, at(7)).grasp.isHolding).toBe(true);
});
