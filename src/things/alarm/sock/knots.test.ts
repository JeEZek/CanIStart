import { expect, test } from 'vitest';
import type { Point } from '../../../core/grab.ts';
import { UPRIGHT } from '../spring.ts';
import { dangle, hangs, mouthOf, pullStraight, type Sock, toeOf } from './knots.ts';

const TILTED = { x: { at: 0.6, speed: 0 }, z: { at: 0, speed: 0 } };

function wait(sock: Sock, steps: number, bell = UPRIGHT): Sock {
  let now = sock;
  for (let i = 0; i < steps; i++) now = dangle(now, bell);
  return now;
}

const apart = (one: Point, other: Point): number =>
  Math.hypot(one.x - other.x, one.y - other.y, one.z - other.z);
/** How long it is, from the mouth of the bell to its toe. */
const longOf = ({ knots }: Sock): number =>
  knots.reduce((sum, knot, i) => sum + apart(knot, knots[i - 1] ?? knot), 0);

test('nobody holds it: it hangs down from the bell, and its foot stands off to one side', () => {
  const { knots } = wait(hangs, 300);
  expect(knots[0]).toEqual(mouthOf(UPRIGHT));
  for (const { x } of knots.slice(0, 5)) expect(Math.abs(x)).toBeLessThan(0.15);
  expect(toeOf({ knots, before: knots }).x).toBeLessThan(-0.35);
  expect(longOf({ knots, before: knots })).toBeCloseTo(longOf(hangs), 1);
});

test('it follows the bell', () => {
  const [first] = wait(hangs, 60, TILTED).knots;
  expect(first).toEqual(mouthOf(TILTED));
  expect(first?.x).toBeGreaterThan(0.6);
});

test('somebody hangs on its toe: it is straight, and let go it swings, calms down and is as long as before', () => {
  const hands = { x: 1.4, y: 1.2, z: 0 };
  const pulled = pullStraight(hangs, UPRIGHT, hands);
  expect(apart(toeOf(pulled), hands)).toBeCloseTo(0);
  expect(longOf(pulled)).toBeCloseTo(apart(mouthOf(UPRIGHT), hands));
  let swings = pulled;
  let least = 0;
  for (let i = 0; i < 120; i++) {
    swings = wait(swings, 1);
    least = Math.min(least, toeOf(swings).x);
  }
  expect(least).toBeLessThan(-0.6);
  const calm = wait(swings, 800);
  expect(longOf(calm)).toBeCloseTo(longOf(hangs), 1);
  expect(apart(toeOf(calm), toeOf(wait(hangs, 800)))).toBeLessThan(0.1);
});
