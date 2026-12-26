import { expect, test } from 'vitest';
import { STILL, type Walker } from '../../core/walk.ts';
import {
  type Car,
  finish,
  isRepaired,
  isRound,
  LIMIT,
  poseOf,
  ROUND,
  start,
  step,
} from './logic.ts';

const at = (x: number, z = 0): Walker => ({ ...STILL, x, z });
const away = at(0, 9);

function wait(car: Car, visitor = away, steps = 600): Car {
  for (let i = 0; i < steps; i++) car = step(car, visitor);
  return car;
}
const shove = (car: Car, side: number) => wait(step(car, at(car.x + side * 1.6)), away, 60);

/** Pushes from alternating sides, as often as it is told. */
function shoves(times: number): Car {
  let car = start;
  for (let i = 0; i < times; i++) car = shove(car, i % 2 ? 1 : -1);
  return car;
}

test('broken: the wheels are square and nothing changes while nobody touches it', () => {
  expect(isRepaired(start)).toBe(false);
  expect(wait(start)).toBe(start);
  expect(wait(start, at(2.5))).toBe(start);
});

test('being repaired: a push moves it away and grinds the wheels once', () => {
  expect(shove(start, -1).x).toBeGreaterThan(1);
  expect(shove(start, 1).x).toBeLessThan(-1);
  expect(shove(start, 1).grinds).toBe(1);
  expect(isRepaired(shoves(ROUND - 1))).toBe(false);
});

test('square wheels always land on a flat side', () => {
  expect(Number.isInteger(shove(start, -1).rolled)).toBe(true);
});

test('it leaps back over the visitor at the end of the road', () => {
  const car = wait(step({ ...start, x: LIMIT }, at(LIMIT - 1.6)), away, 60);
  expect(car.x).toBeLessThan(LIMIT - 1.6);
});

test('it never leaves the road, whoever chases it', () => {
  let car = start;
  let x = -4;
  for (let i = 0; i < 3000; i++) {
    x += Math.sign(poseOf(car).x - x) * (5 / 60);
    car = step(car, at(x));
    expect(Math.abs(poseOf(car).x)).toBeLessThanOrEqual(LIMIT + 1e-9);
  }
  expect(isRound(car)).toBe(true);
});

test('repaired: it drives happily, stops in the middle and stays round', () => {
  const round = shoves(ROUND);
  expect(isRound(round)).toBe(true);
  const repaired = wait(round);
  expect(isRepaired(repaired)).toBe(true);
  expect(repaired.x).toBe(0);
  expect(shove(repaired, 1).grinds).toBe(ROUND);
  expect(isRepaired(shove(repaired, 1))).toBe(true);
});

test('finished: from every state it is round at once and drives happily, twice is like once', () => {
  const moving = step(shoves(2), at(shoves(2).x + 1.6));
  const riding = wait(shoves(ROUND), away, 5);
  for (const car of [start, shoves(3), moving, riding]) {
    const done = finish(car);
    expect(isRepaired(done)).toBe(true);
    expect(poseOf(done)).toEqual(poseOf(car));
    expect(finish(done)).toBe(done);
    expect(poseOf(wait(done, away, 30)).x).not.toBeCloseTo(poseOf(done).x);
    const later = wait(done);
    expect(isRepaired(later)).toBe(true);
    expect(later.x).toBe(0);
    expect(finish(later)).toBe(later);
  }
});
