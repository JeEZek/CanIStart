import { expect, test } from 'vitest';
import { STILL } from '../../core/walk.ts';
import { finish, type Stairs, start } from './logic.ts';
import { noiseOfDoor, noisesOf } from './noises.ts';
import { begin, type Ride } from './ride.ts';
import { FIRST } from './track.ts';

const heard = (before: Stairs, now: Stairs) => noisesOf(before, now).map(({ name }) => name);
const at = (stage: Ride['stage']): Stairs => ({ ...start, ride: { ...begin(STILL, -1), stage } });
const rolling = (way: number, speed: number): Stairs => ({
  ...start,
  roll: { way, speed, arrival: null },
});

test('broken: they stand at the wall and are quiet', () => {
  expect(heard(start, { ...start, steps: 1 })).toEqual([]);
  expect(heard(start, at('comes'))).toEqual([]);
});

test('being repaired: they creak as long as they do not want to, and then the wheels give way', () => {
  expect(heard(at('comes'), at('pushes'))).toEqual(['stairs-push']);
  expect(heard({ ...start, strain: 0.39 }, { ...start, strain: 0.42 })).toEqual(['stairs-push']);
  expect(heard(start, rolling(0.01, 0.1))).toEqual(['stairs-loose']);
});

test('being repaired: the faster they roll over the boards, the louder it is', () => {
  const loudAt = (speed: number) =>
    noisesOf(rolling(0.7, speed), rolling(0.73, speed)).map(({ loud }) => loud ?? 1);
  expect(loudAt(1)).toHaveLength(1);
  expect(loudAt(1)[0]).toBeLessThan(loudAt(3)[0] ?? 0);
  expect(heard(rolling(0.6, 1), rolling(0.61, 1))).toEqual([]);
});

test('being repaired: at the wrong end of the wall they bump', () => {
  expect(heard(rolling(FIRST + 0.01, -1), rolling(FIRST, 0))).toEqual(['stairs-bump']);
});

test('being repaired: he hops on, rides, flies and sits on the blanket', () => {
  expect(heard(at('pushes'), at('hops on'))).toEqual(['jump']);
  expect(heard(at('hops on'), at('rides'))).toEqual(['step-stone']);
  expect(heard(at('rides'), at('flies'))).toEqual(['stairs-fly']);
  expect(heard(at('flies'), at('sits'))).toEqual(['stairs-sit']);
});

test('repaired: they slam against the wall, and a little later the door opens once', () => {
  const comes = finish(start);
  expect(heard(start, comes)).toEqual(['stairs-stop']);
  const arrival = comes.roll.arrival && { ...comes.roll.arrival, steps: 24 };
  const stands = { ...comes, roll: { ...comes.roll, arrival } };
  expect(heard(comes, stands)).toEqual(['stairs-bump']);
  expect(heard(stands, stands)).toEqual([]);
  const door = Array.from({ length: 120 }, (_, i) => noiseOfDoor(i / 60, (i + 1) / 60));
  expect(door.flat().map(({ name }) => name)).toEqual(['stairs-door']);
});
