import { expect, test } from 'vitest';
import { STILL } from '../../core/walk.ts';
import { ROOF } from './floor.ts';
import { isBehindHouse } from './sight.ts';
import { HOUSE } from './track.ts';

const at = (x: number, z: number) => ({ ...STILL, x, z });

test('the house clears up only while he is behind it', () => {
  expect(isBehindHouse(at(HOUSE.x, HOUSE.z - 3))).toBe(true);
  expect(isBehindHouse(at(HOUSE.x, HOUSE.z + 3))).toBe(false);
});

test('it stays solid while he stands on its roof', () => {
  expect(isBehindHouse({ ...at(HOUSE.x, HOUSE.z - 1), y: ROOF })).toBe(false);
});
