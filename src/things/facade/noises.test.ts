import { expect, test } from 'vitest';
import { STILL } from '../../core/walk.ts';
import type { Noise } from '../../shared/noise.ts';
import { CLOUD, FOLDS, fromHouse } from './frame.ts';
import { finish, start, step } from './logic.ts';
import { createNoises } from './noises.ts';

const cloud = fromHouse(CLOUD);

/** Somebody stands so far beside the cloud and only listens. */
function listen(from: typeof start, away: number, steps: number): readonly Noise[] {
  const noisesOf = createNoises();
  const him = { ...STILL, x: cloud.x, z: cloud.z - away };
  const heard: Noise[] = [];
  let facade = from;
  for (let i = 0; i < steps; i++) {
    const before = facade;
    facade = step(facade, him, false);
    heard.push(...noisesOf(before, facade, him));
  }
  return heard;
}
const count = (heard: readonly Noise[], name: Noise['name']) =>
  heard.filter((noise) => noise.name === name).length;

test('broken: over the family it rains, but only near them and only for a while', () => {
  expect(count(listen(start, 6, 600), 'facade-rain')).toBe(13);
  expect(count(listen(start, 6, 1800), 'facade-rain')).toBe(18);
  expect(listen(start, 30, 600)).toEqual([]);
});

test('broken: whoever runs into the front hears it once', () => {
  const noisesOf = createNoises();
  const bumped = { ...start, isBumped: true, steps: 1 };
  expect(noisesOf(start, bumped, STILL).map(({ name }) => name)).toEqual(['facade-bump']);
  expect(noisesOf(bumped, bumped, STILL)).toEqual([]);
});

test('repaired: one fold after the other slams open, each of them higher, and then the rain stops', () => {
  const heard = listen(finish(start), 6, 600);
  const folds = heard.filter(({ name }) => name === 'facade-fold').map(({ pitch }) => pitch ?? 0);
  expect(folds).toHaveLength(FOLDS);
  expect(folds).toEqual([...folds].sort((one, other) => one - other));
  expect(count(heard, 'facade-rain')).toBeLessThan(3);
});
