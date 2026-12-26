import { expect, test } from 'vitest';
import { STILL } from '../../core/walk.ts';
import { ROOF } from './floor.ts';
import { TOP } from './friend.ts';
import { isBehindHouse, isBehindStairs } from './sight.ts';
import { HOUSE, pointFrom, spotAt } from './track.ts';

const at = (x: number, z: number) => ({ ...STILL, x, z });
const stairs = spotAt(0);
/** The middle of the stairs. */
const middle = pointFrom(stairs, stairs.turn, 0, 1);

test('the stairs clear up only while they hide the visitor', () => {
  expect(isBehindStairs(0, at(middle.x, middle.z - 1.2))).toBe(true);
  expect(isBehindStairs(0, at(middle.x, middle.z + 3))).toBe(false);
  expect(isBehindStairs(0, at(middle.x - 4, middle.z - 1.2))).toBe(false);
});

test('the house clears up only while he is behind it', () => {
  expect(isBehindHouse(at(HOUSE.x, HOUSE.z - 3))).toBe(true);
  expect(isBehindHouse(at(HOUSE.x, HOUSE.z + 3))).toBe(false);
});

test('they stay solid while he stands on them, and so does the house below him', () => {
  expect(isBehindStairs(0, { ...at(middle.x, middle.z), y: TOP })).toBe(false);
  expect(isBehindHouse({ ...at(HOUSE.x, HOUSE.z - 1), y: ROOF })).toBe(false);
});
