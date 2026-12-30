import { expect, test } from 'vitest';
import { reaches } from './arrow.ts';
import { clock, RUNS_AT, SPANS } from './clock.ts';
import { createMotion, isCalm, type Kind, motionOf, planStart } from './motion.ts';

const PLACE = { x: 8.2, z: -8.8 };
const STANDS = { high: 0, wide: 1, tall: 1, leanX: 0, leanZ: 0 };
const lookAt = (kind: Kind, since: number) => {
  const start = planStart(kind, PLACE);
  return { ...motionOf(start, createMotion(), start.at + since) };
};

test.each(['tree', 'house', 'furniture', 'thing'] as const)(
  'a %s is not there, then it moves, and in the end it stands quite still',
  (kind) => {
    expect(lookAt(kind, -0.01)).toMatchObject({ wide: 0, tall: 0 });
    expect(lookAt(kind, 0.1)).not.toEqual(STANDS);
    expect(lookAt(kind, 0.4)).not.toEqual(STANDS);
    expect(lookAt(kind, 5)).toEqual(STANDS);
  },
);

test('a tree is pulled out of the ground: first it gets wide, then high', () => {
  const early = lookAt('tree', 0.12);
  expect(early.high).toBe(0);
  expect(early.wide).toBeGreaterThan(0.8);
  expect(early.tall).toBeLessThan(0.1);
  expect(lookAt('tree', 0.36).tall).toBeGreaterThan(0.9);
});

test('a house falls from above and touches the ground when the arrow is there', () => {
  const start = planStart('house', PLACE);
  const lands = reaches('houses', PLACE);
  const highAt = (now: number) => motionOf(start, createMotion(), now).high;
  expect(highAt(start.at + 0.01)).toBeGreaterThan(15);
  expect(highAt(lands)).toBeCloseTo(0);
  // It is squeezed when it hits the ground.
  expect(motionOf(start, createMotion(), lands + 0.01).tall).toBeLessThan(0.7);
});

test('what is light bounces higher than a house', () => {
  const highest = (kind: Kind) =>
    Math.max(...Array.from({ length: 60 }, (_, i) => lookAt(kind, 0.17 + i / 100).high));
  expect(highest('thing')).toBeGreaterThan(2 * highest('house'));
});

test('everything stands still long before the visitor comes', () => {
  for (const layer of ['trees', 'houses', 'things'] as const) {
    clock.value = SPANS[layer][1];
    expect(isCalm(layer)).toBe(false);
    clock.value = RUNS_AT - 3;
    expect(isCalm(layer)).toBe(true);
  }
});
