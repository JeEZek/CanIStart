import { expect, test } from 'vitest';
import { shorten } from '../../core/input.ts';
import { type Land, standAt, type Walker, walk } from '../../core/walk.ts';
import { HALF, heightAt } from '../map.ts';
import { touchSky } from './touch.ts';

const land: Land = { heightAt, obstacles: [] };

/** Runs for some seconds in one direction. */
function run(visitor: Walker, right: number, ahead: number, seconds: number): Walker {
  const wish = { ...shorten(right, ahead), jump: false };
  for (let i = 0; i < seconds * 60; i++) visitor = walk(visitor, wish, land);
  return visitor;
}

test('whoever runs into the sky touches it with his nose, whoever walks by does not', () => {
  const atBack = run(standAt(3, -40, land), 0, 1, 3);
  expect(touchSky(atBack)).toMatchObject({ x: 3, z: -HALF });
  expect(touchSky(run(standAt(40, 20, land), 1, 0, 3))).toMatchObject({ x: HALF });
  expect(touchSky(run(atBack, 1, 0, 1))).toBeNull();
  expect(touchSky(standAt(0, 0, land))).toBeNull();
});

test('nobody touches the sky from outside', () => {
  expect(touchSky(run(standAt(-60, 0, land), 1, 0, 5))).toBeNull();
  expect(touchSky(run(standAt(0, -60, land), 0, -1, 5))).toBeNull();
});
