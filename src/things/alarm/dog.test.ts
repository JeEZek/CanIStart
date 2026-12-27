import { expect, test } from 'vitest';
import type { Point } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { STILL } from '../../core/walk.ts';
import { type Dog, dogAtHome, heightOf, moveDog, SEAT } from './dog.ts';

const visitor = { ...STILL, x: -0.7, z: 2 };

function play(dog: Dog, seconds: number, goal: Point | null, isGlad = false): readonly Dog[] {
  const all = [dog];
  for (let i = 0; i < seconds / STEP_SECONDS; i++)
    all.push(moveDog(all.at(-1) ?? dog, visitor, goal, isGlad));
  return all;
}

test('while nobody helps, the dog runs to and fro between the rope and the bed', () => {
  const places = play(dogAtHome, 14, null).map(({ x }) => x);
  const way = places.reduce((sum, x, i) => sum + Math.abs(x - (places[i - 1] ?? x)), 0);
  expect(Math.max(...places) - Math.min(...places)).toBeGreaterThan(2);
  expect(way).toBeGreaterThan(5);
});

test('it sits down and watches whoever comes to the rope, and jumps when he pulls', () => {
  const sits = play(dogAtHome, 3, SEAT).at(-1) ?? dogAtHome;
  expect(Math.hypot(sits.x - SEAT.x, sits.z - SEAT.z)).toBeLessThan(0.1);
  expect(sits.low).toBeCloseTo(1);
  expect(sits.gaze).toBeCloseTo(Math.atan2(visitor.x - sits.x, visitor.z - sits.z));
  const highest = Math.max(...play(sits, 1, SEAT, true).map(heightOf));
  expect(highest).toBeGreaterThan(0.5);
});

test('it never falls out of the air: it lands before it sits down', () => {
  const [, ...jumps] = play(play(dogAtHome, 3, SEAT, true).at(-1) ?? dogAtHome, 0.13, SEAT, true);
  const lands = play(jumps.at(-1) ?? dogAtHome, 1, SEAT).map(heightOf);
  lands.forEach((high, i) => {
    expect(Math.abs(high - (lands[i - 1] ?? high))).toBeLessThan(0.15);
  });
  expect(lands.at(-1)).toBe(0);
});

test('in the end it runs to the sock, around the visitor, and jumps for joy', () => {
  // He sits exactly between the dog and the sock.
  const sock = { x: visitor.x * 2 - SEAT.x, y: 0.3, z: visitor.z * 2 - SEAT.z };
  const all = play({ ...dogAtHome, ...SEAT }, 3.6, sock, true);
  for (const { x, z } of all) expect(Math.hypot(x - visitor.x, z - visitor.z)).toBeGreaterThan(0.7);
  const there = all.at(-1) ?? dogAtHome;
  expect(Math.hypot(there.x - sock.x, there.z - sock.z)).toBeLessThan(0.1);
  expect(there.y).toBeCloseTo(sock.y, 1);
  expect(there.jumped).toBeGreaterThan(0);
});
