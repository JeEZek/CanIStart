import { expect, test } from 'vitest';
import { EMPTY_HANDS, type Grip, handle } from './grab.ts';
import type { Wish } from './input.ts';
import { STILL, type Walker } from './walk.ts';

const GRIP: Grip = {
  at: { x: 0, y: 1.8, z: 1 },
  root: { x: 0, y: 3, z: 0 },
  free: 1.5,
};
const NOTHING: Wish = { right: 0, ahead: 0, jump: false };
const at = (z: number): Walker => ({ ...STILL, y: 1, z, turn: Math.PI });

test('far away from orange things his hands are empty', () => {
  expect(handle(at(6), NOTHING, GRIP).grasp).toBe(EMPTY_HANDS);
  expect(handle(at(1.6), NOTHING, null).grasp).toBe(EMPTY_HANDS);
});

test('near something orange he looks at it, and when he stands he turns to it', () => {
  const aside = { ...at(1.6), x: 1 };
  const { grasp, walker } = handle(aside, NOTHING, GRIP);
  expect(grasp.goal).toEqual(GRIP.at);
  expect(walker.turn).toBeGreaterThan(aside.turn);
  expect(handle(aside, { ...NOTHING, right: 1 }, GRIP).walker).toBe(aside);
});
