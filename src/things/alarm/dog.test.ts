import { expect, test } from 'vitest';
import { STEP_SECONDS } from '../../core/steps.ts';
import { asleep, type Rescue } from './crew/rescue.ts';
import { type Dog, dogAtHome, heightOf, moveDog } from './dog.ts';
import { farFrom, type Way } from './ways.ts';

const near = { x: -0.7, z: 2 };
const far = { x: 6, z: 6 };
/** What happens after the bell has rung: they wake up, the water comes, and at the end everything is out. */
const RINGS: Rescue = { ...asleep, steps: 1 };
const SPRAYS: Rescue = { ...RINGS, rolled: 1 };
const IS_OUT: Rescue = { ...SPRAYS, aimed: 10_000 };

function play(dog: Dog, seconds: number, visitor: Way, rescue = asleep): readonly Dog[] {
  const all = [dog];
  for (let i = 0; i < seconds / STEP_SECONDS; i++)
    all.push(moveDog(all.at(-1) ?? dog, visitor, rescue));
  return all;
}
const after = (...how: Parameters<typeof play>): Dog => play(...how).at(-1) ?? dogAtHome;

test('while nobody helps, the dog runs to and fro between the bell and the bed', () => {
  const places = play(dogAtHome, 14, far).map(({ x }) => x);
  const way = places.reduce((sum, x, i) => sum + Math.abs(x - (places[i - 1] ?? x)), 0);
  expect(Math.max(...places) - Math.min(...places)).toBeGreaterThan(2);
  expect(way).toBeGreaterThan(5);
});

test('it sits down and watches whoever comes to the bell', () => {
  const sits = after(dogAtHome, 3, near);
  expect(sits.low).toBeCloseTo(1);
  expect(sits.gaze).toBeCloseTo(Math.atan2(near.x - sits.x, near.z - sits.z));
});

test('when the bell rings it jumps beside the sleeper, and as soon as the water comes it sits and watches', () => {
  const jumps = play(after(dogAtHome, 3, near), 4, near, RINGS);
  expect(Math.max(...jumps.map(heightOf))).toBeGreaterThan(0.5);
  const barks = jumps.at(-1) ?? dogAtHome;
  expect(barks.x).toBeGreaterThan(2.5);
  expect(after(barks, 2, near, SPRAYS).low).toBeCloseTo(1);
});

test('it never falls out of the air: it lands before it sits down', () => {
  const jumps = after(after(dogAtHome, 4, near, RINGS), 0.13, near, RINGS);
  const lands = play(jumps, 2, near, SPRAYS).map(heightOf);
  lands.forEach((high, i) => {
    expect(Math.abs(high - (lands[i - 1] ?? high))).toBeLessThan(0.15);
  });
  expect(lands.at(-1)).toBe(0);
});

test('in the end it runs around the visitor and jumps for joy beside him', () => {
  const watches = after(dogAtHome, 4, near, SPRAYS);
  // He stands on its way, whatever side it wants to come to.
  for (const him of [near, { x: 1.4, z: 0.6 }, { x: 4, z: 1 }]) {
    const all = play(watches, 5, him, IS_OUT);
    for (const dog of all.slice(30)) expect(farFrom(dog, him)).toBeGreaterThan(0.7);
    const there = all.at(-1) ?? dogAtHome;
    expect(farFrom(there, him)).toBeLessThan(1.1);
    expect(there.jumped).toBeGreaterThan(0);
  }
});
