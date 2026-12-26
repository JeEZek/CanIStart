import { expect, test } from 'vitest';
import type { Wish } from '../core/input.ts';
import { type Land, standAt, type Walker, walk } from '../core/walk.ts';
import { FLOOR, HALF, HILL, HOUSES, heightAt, isInside, LAKE, START } from './map.ts';

const land: Land = { heightAt, obstacles: [] };
const TO_US: Wish = { right: 0, ahead: -1, jump: false };
const AHEAD: Wish = { right: 0, ahead: 1, jump: false };

/** Runs for some seconds, and at every step he jumps as soon as he can, if he wants to. */
function run(visitor: Walker, wish: Wish, seconds: number, jumps = false): Walker {
  for (let i = 0; i < seconds * 60; i++)
    visitor = walk(visitor, { ...wish, jump: jumps && i % 12 === 0 }, land);
  return visitor;
}

test('there is dry land, a hill and a shallow lake', () => {
  expect(heightAt(START.x, START.z)).toBeGreaterThan(0.2);
  expect(heightAt(HILL.x, HILL.z)).toBeGreaterThan(5);
  expect(heightAt(LAKE.x, LAKE.z)).toBeLessThan(0);
  expect(heightAt(LAKE.x, LAKE.z)).toBeGreaterThan(-0.35);
  for (const { x, z } of HOUSES) expect(heightAt(x, z)).toBeGreaterThan(0.2);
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
