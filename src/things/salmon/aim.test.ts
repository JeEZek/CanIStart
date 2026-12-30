import { expect, test } from 'vitest';
import { STILL } from '../../core/walk.ts';
import { findWater } from './aim.ts';
import { awayFrom, SIGN_AT, stayInside } from './pool.ts';
import { start } from './state.ts';

/** Deep water up to a round shore. */
const heightAt = (x: number, z: number) => (Math.hypot(x - 2, (z + 1) * 1.5) < 9 ? -0.26 : 0.3);

/** Every place in the lake where he can stand and throw. */
const PLACES = Array.from({ length: 200 }, (_, i) => ({
  ...STILL,
  ...stayInside({ x: ((i * 7) % 20) - 8, z: Math.floor(i / 20) - 6 }),
}));

test('wherever he stands, a slice falls into deep water beside him, and its fish too', () => {
  for (const him of PLACES) {
    const { at, to } = findWater(him, [], heightAt);
    const label = `${him.x}, ${him.z}`;
    expect(heightAt(at.x, at.z), label).toBeLessThan(0);
    expect(heightAt(to.x, to.z), label).toBeLessThan(0);
    expect(awayFrom(at, him), label).toBeGreaterThan(1.5);
    expect(awayFrom(at, him), label).toBeLessThan(3);
  }
});

test('the sign does not hide it, and it does not fall onto another slice', () => {
  const him = { ...STILL, x: SIGN_AT.x - 2.14, z: SIGN_AT.z + 0.22 };
  expect(awayFrom(findWater(him, [], () => -1).at, SIGN_AT)).toBeGreaterThan(1.7);
  const [other] = start.fish;
  if (!other) throw new Error('nobody swims');
  const first = findWater(STILL, [], () => -1).at;
  const second = findWater(STILL, [{ ...other, ...first }], () => -1).at;
  expect(awayFrom(first, second)).toBeGreaterThan(1);
});
