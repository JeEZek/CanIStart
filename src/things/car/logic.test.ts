import { expect, test } from 'vitest';
import type { Wish } from '../../core/input.ts';
import { type Land, STILL, type Walker, walk } from '../../core/walk.ts';
import {
  type Car,
  finish,
  floorAt,
  isRepaired,
  isRound,
  poseOf,
  ROUND,
  start,
  step,
} from './logic.ts';
import { isInside, LIMIT, ROOM } from './road.ts';

interface Game {
  readonly car: Car;
  readonly walker: Walker;
}

const STANDS: Wish = { right: 0, ahead: 0, jump: false };
const LEFT: Wish = { ...STANDS, right: -1 };
const RIGHT: Wish = { ...STANDS, right: 1 };
const UP: Wish = { ...STANDS, ahead: 1 };
const DOWN: Wish = { ...STANDS, ahead: -1 };

const at = (x: number, z = 0): Walker => ({ ...STILL, x, z });
const away = at(0, 9);

/** He plays with his real legs. `check` looks at every step. */
function play(game: Game, wish: Wish, steps: number, check = (_: Game) => {}): Game {
  let now = game;
  for (let i = 0; i < steps; i++) {
    const { car, walker } = now;
    const land: Land = {
      heightAt: (x, z) => Math.max(0, floorAt(car, walker, { x, z })),
      obstacles: [],
    };
    const next = walk(walker, wish, land);
    now = { car: step(car, next), walker: next };
    check(now);
  }
  return now;
}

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

test.each([
  ['the front', at(-4, 0.2), RIGHT],
  ['behind', at(4, 0.2), LEFT],
  ['the side', at(0, 3), UP],
  ['the far side', at(0, -3), DOWN],
])('nobody runs through it from %s or jumps on it', (_, from, wish) => {
  play({ car: start, walker: from }, { ...wish, jump: true }, 600, ({ car, walker }) => {
    expect(walker.y).toBeLessThan(1.5);
    if (car.move?.kind !== 'leap') expect(isInside(ROOM, poseOf(car).x, walker)).toBe(false);
  });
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
