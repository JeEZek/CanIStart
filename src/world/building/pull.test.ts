import { expect, test } from 'vitest';
import { PULLS } from './arrow.ts';
import { RUNS_AT, SPANS } from './clock.ts';
import { pulledAt } from './pull.ts';

test('the ground hangs at the arrow like a tent', () => {
  const now = PULLS.lets - 0.01;
  expect(pulledAt(PULLS, PULLS.from)).toBe(0);
  expect(pulledAt(PULLS, now)).toBeGreaterThan(14);
  const beside = [0, 5, 10, 20, 40].map((away) => pulledAt({ x: PULLS.x - away, z: PULLS.z }, now));
  expect(beside).toEqual(beside.toSorted((one, other) => other - one));
});

test('when the arrow lets go, a wave runs to all sides and gets lower', () => {
  /** Where the ground is highest now, and how high. */
  const crest = (now: number) =>
    Array.from({ length: 60 }, (_, away) => ({
      away,
      high: pulledAt({ x: PULLS.x, z: PULLS.z + away }, now),
    })).reduce((one, other) => (other.high > one.high ? other : one));
  const [first, second] = [crest(PULLS.lets + 0.3), crest(PULLS.lets + 0.4)];
  expect(first.away).toBeGreaterThan(30);
  expect(second.away).toBeGreaterThan(first.away + 10);
  expect(second.high).toBeLessThan(first.high);
});

test('the land lies still before anything stands on it', () => {
  for (const now of [SPANS.trees[0], SPANS.houses[0], RUNS_AT])
    for (let x = -40; x <= 40; x += 10)
      expect(Math.abs(pulledAt({ x, z: 0 }, now))).toBeLessThan(0.01);
});
