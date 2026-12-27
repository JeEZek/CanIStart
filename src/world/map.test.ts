import { expect, test } from 'vitest';
import type { Wish } from '../core/input.ts';
import { type Land, standAt, type Walker, walk } from '../core/walk.ts';
import {
  AT_THE_BORDERS,
  FLOOR,
  HALF,
  HILL,
  HOUSES,
  heightAt,
  isInside,
  LADDER,
  LAKE,
  START,
  WALL_THICK,
} from './map.ts';

const land: Land = { heightAt, obstacles: [] };
const TO_US: Wish = { right: 0, ahead: -1, jump: false };
const AHEAD: Wish = { right: 0, ahead: 1, jump: false };
const RIGHT: Wish = { right: 1, ahead: 0, jump: false };
const LEFT: Wish = { right: -1, ahead: 0, jump: false };

/** Runs for some seconds, and at every step he jumps as soon as he can, if he wants to. */
function run(visitor: Walker, wish: Wish, seconds: number, jumps = false): Walker {
  for (let i = 0; i < seconds * 60; i++)
    visitor = walk(visitor, { ...wish, jump: jumps && i % 12 === 0 }, land);
  return visitor;
}

test('there is dry land, a hill and a shallow lake', () => {
  expect(heightAt(START.x, START.z)).toBeGreaterThan(0.2);
  expect(heightAt(HILL.x, HILL.z)).toBeGreaterThan(2.5);
  expect(heightAt(LAKE.x, LAKE.z)).toBeLessThan(0);
  expect(heightAt(LAKE.x, LAKE.z)).toBeGreaterThan(-0.35);
  for (const { x, z } of HOUSES) expect(heightAt(x, z)).toBeGreaterThan(0.2);
});

test('the walls stop him from inside, also when he jumps', () => {
  for (const jumps of [false, true]) {
    expect(run(standAt(0, -40, land), AHEAD, 4, jumps).z).toBeGreaterThan(-HALF);
    expect(run(standAt(-40, 20, land), LEFT, 4, jumps).x).toBeGreaterThan(-HALF);
    expect(run(standAt(40, 20, land), RIGHT, 4, jumps).x).toBeLessThan(HALF);
  }
});

test('they stop him from outside too', () => {
  const outside = run(standAt(-60, 0, land), RIGHT, 5, true);
  expect(outside.x).toBeLessThan(-HALF - WALL_THICK);
  expect(run(outside, RIGHT, 1).y).toBe(FLOOR);
});

test('at the front he comes down to the white floor, and one jump brings him up again', () => {
  for (const x of [-40, -11, 0, 23, 40]) {
    const down = run(standAt(x, 44, land), TO_US, 2);
    expect(down.y).toBe(FLOOR);
    expect(isInside(down.x, down.z)).toBe(false);
    expect(run(down, AHEAD, 3).z).toBeGreaterThan(HALF);
    expect(isInside(x, run(down, AHEAD, 3, true).z)).toBe(true);
  }
});

test('nothing that stands at a wall pushes him into it or on its top', () => {
  const crowded: Land = { heightAt, obstacles: AT_THE_BORDERS };
  for (let way = 0; way < 2 * Math.PI; way += 0.1) {
    const wish = { right: -Math.cos(way), ahead: Math.sin(way), jump: false };
    const from = { x: LADDER.x + 2 * Math.cos(way), z: LADDER.z + 2 * Math.sin(way) };
    let visitor = standAt(Math.max(from.x, 1 - HALF), from.z, crowded);
    for (let i = 0; i < 240; i++) {
      visitor = walk(visitor, wish, crowded);
      expect(isInside(visitor.x, visitor.z)).toBe(true);
      expect(visitor.y).toBeLessThan(3);
    }
  }
});
