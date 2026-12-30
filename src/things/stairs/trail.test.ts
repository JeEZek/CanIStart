import { expect, test } from 'vitest';
import { NO_WISH, type Wish } from '../../core/input.ts';
import { STILL } from '../../core/walk.ts';
import { actOf, start, step } from './logic.ts';
import { placeAt } from './track.ts';
import { createTrail } from './trail.ts';

const HOLDS: Wish = { ...NO_WISH, grabs: 'near' };

/** Counts the clouds that fly up in every stage of the ride. He stands near the stairs from the beginning. */
function count(wish: Wish): Readonly<Record<string, number>> {
  const clouds: Record<string, number> = {};
  let stage = 'alone';
  const raise = createTrail(() => {
    clouds[stage] = (clouds[stage] ?? 0) + 1;
  });
  let stairs = start;
  let visitor = { ...STILL, ...placeAt(0, { aside: -1, out: 4 }) };
  for (let i = 0; i < 480; i++) {
    const before = stairs;
    visitor = actOf(stairs)?.walker ?? visitor;
    stairs = step(stairs, visitor, wish);
    stage = stairs.ride?.stage ?? 'alone';
    raise(before, stairs);
  }
  return clouds;
}

test('dust flies up while he pushes and rides, at the door and all around him where he lands', () => {
  const { alone, comes, pushes = 0, rides = 0, flies, sits } = count(HOLDS);
  expect([alone, comes]).toEqual([undefined, undefined]);
  expect(pushes).toBeGreaterThan(10);
  expect(rides).toBeGreaterThan(10);
  expect(flies).toBeGreaterThan(4);
  expect(sits).toBe(9);
});

test('as long as nobody touches the stairs there is no dust at all', () => {
  expect(count(NO_WISH)).toEqual({});
});
