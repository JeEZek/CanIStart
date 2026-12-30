import { expect, test } from 'vitest';
import { STILL } from '../../core/walk.ts';
import { DOWN_AFTER, type Friend, moveFriend } from './friend.ts';

test.each([
  ['sits on the blanket, right beside the foot of the stairs', 3.27, 1.2],
  ['stands where the man wants to stand', 3.2, 0.4],
])('the visitor %s: the man leaves him his place and steps aside without a jump', (_, x, z) => {
  const visitor = { ...STILL, x, z };
  const first = moveFriend(null, DOWN_AFTER, visitor);
  if (!first) throw new Error('He has not come down.');
  let man: Friend = first;
  let farthest = 0;
  for (let i = 0; i < 600; i++) {
    const next = moveFriend(man, 9, visitor) ?? man;
    farthest = Math.max(farthest, Math.hypot(next.x - man.x, next.z - man.z));
    man = next;
  }
  expect(Math.hypot(man.x - x, man.z - z)).toBeGreaterThan(0.7);
  expect(farthest).toBeLessThan(0.15);
});
