import { expect, test } from 'vitest';
import { STILL, type Walker } from '../../core/walk.ts';
import { FOLDED, FULL, fromHouse } from './logic.ts';
import { isBehindHouse } from './sight.ts';

const at = (x: number, z: number): Walker => ({ ...STILL, x, z });
const front = fromHouse({ x: 0, deep: 0 });

test('the front hides whoever is right behind it, but not who stands before it or far away', () => {
  expect(isBehindHouse(FOLDED, at(front.x, front.z - 1.5))).toBe(true);
  expect(isBehindHouse(FOLDED, at(front.x, front.z + 1.5))).toBe(false);
  expect(isBehindHouse(FOLDED, at(front.x, front.z - 7))).toBe(false);
  expect(isBehindHouse(FOLDED, at(front.x + 5, front.z - 1.5))).toBe(false);
});

test('the whole house hides more than its front', () => {
  const { x, z } = fromHouse({ x: 0, deep: FULL - 0.5 });
  expect(isBehindHouse(FOLDED, at(x, z - 1))).toBe(false);
  expect(isBehindHouse(FULL, at(x, z - 1))).toBe(true);
});
