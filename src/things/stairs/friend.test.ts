import { expect, test } from 'vitest';
import { STILL } from '../../core/walk.ts';
import { DOWN_AFTER, moveFriend } from './friend.ts';

test('the man leaves the visitor his place', () => {
  const visitor = { ...STILL, x: 3.2, z: 0.4 };
  let man = moveFriend(null, DOWN_AFTER, visitor);
  expect(man).not.toBeNull();
  for (let i = 0; i < 600; i++) man = moveFriend(man, 9, visitor);
  expect(man && Math.hypot(man.x - visitor.x, man.z - visitor.z)).toBeGreaterThan(0.7);
});
