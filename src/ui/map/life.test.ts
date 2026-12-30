import { expect, test } from 'vitest';
import { moveOf } from './life.ts';

const STILL = { right: 0, down: 0, turn: 0, isMirrored: false };

test('what is still broken lies still on the map', () => {
  for (const name of ['car', 'alarm', 'stairs']) expect(moveOf(name, -1)).toEqual(STILL);
});

test('a drawing waits until it has landed, and it begins to swim from there', () => {
  expect(moveOf('salmon', 0.6)).toEqual(STILL);
  expect(Math.abs(moveOf('salmon', 1.11).right)).toBeLessThan(0.01);
});

test('the car drives around its place and turns back after half of the round', () => {
  const round = Array.from({ length: 60 }, (_, i) => moveOf('car', 2 + i * 0.05));
  expect(new Set(round.map(({ isMirrored }) => isMirrored)).size).toBe(2);
  for (const { right, down } of round) expect(Math.hypot(right, down)).toBeLessThan(0.31);
});

test('the bell rings, and between two times it is quiet', () => {
  const turns = Array.from({ length: 200 }, (_, i) => Math.abs(moveOf('alarm', 2 + i * 0.05).turn));
  expect(Math.max(...turns)).toBeGreaterThan(0.2);
  expect(turns.filter((turn) => turn === 0).length).toBeGreaterThan(40);
});

test('the stairs stay where they are', () => {
  expect(moveOf('stairs', 9)).toEqual(STILL);
});
