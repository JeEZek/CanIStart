import { expect, test } from 'vitest';
import { FLOOR, groundAt, LAKE, SQUARE, START } from '../../world/map.ts';
import { IN_THE_FOREST } from '../extras.ts';
import { PLACES } from '../places.ts';
import { stepAt } from './underfoot.ts';

const onGround = (x: number, z: number, above = 0) => stepAt(x, groundAt(x, z) + above, z);

test('every ground has its own step', () => {
  expect(onGround(START.x, START.z)).toBe('step-path');
  expect(onGround(-30, 36)).toBe('step-grass');
  expect(onGround(SQUARE.x, SQUARE.z + 7)).toBe('step-stone');
  expect(onGround(LAKE.x, LAKE.z)).toBe('step-water');
  expect(stepAt(0, FLOOR, 52)).toBe('step-wood');
});

test('on the stairs of steel it is hard, on the roof and on the bench it is wood', () => {
  const { x, z } = PLACES.stairs;
  expect(onGround(x, z, 1)).toBe('step-stone');
  expect(onGround(x, z, 3)).toBe('step-wood');
  expect(onGround(-30, 36, 0.5)).toBe('step-wood');
});

test('on the monument, the stone and the bricks one stands on stone', () => {
  const hard = IN_THE_FOREST.filter(({ isHard }) => isHard);
  expect(hard).toHaveLength(3);
  for (const { x, z } of hard) expect(onGround(x, z, 0.6)).toBe('step-stone');
});
