import { expect, test } from 'vitest';
import { STILL } from '../../core/walk.ts';
import { noisesOf } from './noises.ts';
import { type Lake, type Moment, start } from './state.ts';
import { burst } from './water.ts';

const heard = (before: Lake, now: Lake) => noisesOf(before, now).map(({ name }) => name);
const at = (moment: Moment): Lake => ({
  ...start,
  him: { moment, age: 0, walker: STILL, from: STILL, to: STILL },
});

test('broken: slices swim around and are quiet', () => {
  expect(heard(start, { ...start, steps: 1 })).toEqual([]);
});

test('being repaired: he throws a slice, and one hears it as soon as it leaves his hands', () => {
  expect(heard(at('dashes'), at('scoops'))).toEqual([]);
  expect(heard(at('scoops'), at('looks'))).toEqual(['salmon-throw']);
  expect(heard(at('looks'), at('looks'))).toEqual([]);
});

test('repaired: it falls into the water with one soft splash. The small ones stay silent', () => {
  const place = { x: 2, z: 1 };
  const falls = { ...start, bursts: [burst('column', place), burst('splash', place)] };
  expect(noisesOf(start, falls)).toEqual([{ name: 'salmon-plunge', at: place }]);
  const later = { ...start, bursts: falls.bursts.map((one) => ({ ...one, age: 1 })) };
  expect(noisesOf(falls, later)).toEqual([]);
});
