import { expect, test } from 'vitest';
import { finish, start } from './logic.ts';
import { createNoises } from './noises.ts';
import { standAt } from './road.ts';

const near = standAt(start.way);
const far = { x: 60, z: 0 };
const round = finish(start);

const heard = (...[before, now, him = near]: readonly [typeof start, typeof start, typeof far?]) =>
  createNoises()(before, now, him).map(({ name }) => name);

test('broken: it stands there and is quiet until somebody runs into it', () => {
  expect(heard(start, { ...start, steps: 34 })).toEqual([]);
  expect(heard(start, { ...start, isPushed: true })).toEqual(['car-nudge']);
  expect(heard({ ...start, isPushed: true }, { ...start, isPushed: true })).toEqual([]);
});

test('being repaired: its square wheels stumble, and then one hears no crack', () => {
  expect(heard(start, { ...start, hit: 2 })).toEqual(['car-stumble']);
  expect(heard(start, { ...start, grinds: 1 })).toEqual(['car-crack']);
  expect(heard(start, { ...start, grinds: 1, hit: -2 })).toEqual(['car-stumble']);
  expect(heard(start, round)).toContain('car-horn');
});

test('repaired: it putters, leaps and comes down again', () => {
  const drives = { ...round, speed: 10 };
  expect(heard(drives, { ...drives, steps: 9 })).toEqual(['car-putt']);
  expect(heard(drives, { ...drives, steps: 10 })).toEqual([]);
  const up = { ...drives, y: 0.2, rise: 10 };
  expect(heard(drives, up)).toEqual(['car-leap']);
  expect(heard(up, { ...up, rise: 9.7 })).toEqual([]);
  expect(heard(up, drives)).toEqual(['car-land']);
});

test('repaired: from far away one does not hear the motor, and after a while nobody does', () => {
  const now = { ...round, speed: 10, steps: 9 };
  const loudOf = (him: typeof far, times: number) => {
    const noises = createNoises();
    let loud = 0;
    for (let i = 0; i < times; i++) loud = noises(round, now, him)[0]?.loud ?? 0;
    return loud;
  };
  expect(loudOf(near, 1)).toBeGreaterThan(0.5);
  expect(loudOf(far, 1)).toBe(0);
  expect(loudOf(near, 700)).toBe(0);
});
