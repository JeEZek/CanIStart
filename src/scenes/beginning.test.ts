import { expect, test } from 'vitest';
import { THINGS_AT } from '../world/building/arrow.ts';
import { ROOM } from './places.ts';

test('the arrow stops at every broken thing', () => {
  // Whoever moves a thing also has to tell the arrow.
  for (const { x, z } of ROOM)
    expect(
      THINGS_AT.some((at) => at.x === x && at.z === z),
      `${x}, ${z}`,
    ).toBe(true);
});
