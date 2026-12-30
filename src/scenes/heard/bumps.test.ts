import { expect, test } from 'vitest';
import { momentOf, namesOf } from '../../../tests/moment.ts';
import { RUN_SPEED } from '../../core/walk.ts';
import type { Noise } from '../../shared/noise.ts';
import { createBumps } from './bumps.ts';
import type { Moment } from './moment.ts';

/** He runs to the right for half a second, and then something stands in his way. */
function run(others: Partial<Moment> = {}, told: readonly Noise[] = [], stands = 30) {
  const bumps = createBumps();
  const heard: Noise[] = [];
  let last = { ...momentOf(), ...others };
  for (let i = 1; i < 30 + stands; i++) {
    const x = (Math.min(i, 30) * RUN_SPEED) / 60;
    const now = { ...momentOf({ him: { x, speedX: RUN_SPEED } }), ...others };
    heard.push(...bumps(now, last, i === 30 ? told : []));
    last = now;
  }
  return namesOf(heard);
}

test('he runs into something, and one hears it once', () => {
  expect(run()).toEqual(['bump']);
});

test('whoever runs on against it does not bump again', () => {
  expect(run({}, [], 200)).toEqual(['bump']);
});

test('nothing while he pulls at something', () => {
  expect(run({ grasp: momentOf({ grasp: { isHolding: true } }).grasp })).toEqual([]);
});

test('a thing that tells it itself is not heard twice', () => {
  expect(run({}, [{ name: 'car-nudge' }], 5)).toEqual([]);
  expect(run({}, [{ name: 'car-horn' }], 5)).toEqual(['bump']);
});
