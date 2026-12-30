import { expect, test } from 'vitest';
import { STILL, type Walker } from '../../core/walk.ts';
import { come } from './coming.ts';
import { floorAt } from './floor.ts';
import { DOOR, FIRST, placeAt } from './track.ts';

const SECOND = 60;
/** Up to this height his foot gets in one step. Everything higher would be the side of the stairs or a wall. */
const FOOT = 0.45;
/** From so far away he comes, in degrees around the stairs. 0 is in front of the lowest step, behind them is the house. */
const AWAY = 3;
const SIDES = Array.from({ length: 21 }, (_, i) => i * 10 - 100);

/** Runs from there to the left or the right rail. Returns every step of it. */
function run(degrees: number, way: number, side: number): readonly Walker[] {
  const turn = (degrees * Math.PI) / 180;
  const from = { aside: Math.sin(turn) * AWAY, out: 1 + Math.cos(turn) * AWAY };
  const all: Walker[] = [{ ...STILL, ...placeAt(way, from) }];
  for (let i = 0; i < 4 * SECOND; i++) {
    const { him, isThere } = come(all.at(-1) ?? STILL, way, { aside: side * 1.1, out: 2 }, 0);
    all.push(him);
    if (isThere) return all;
  }
  throw new Error(`He does not get there from ${degrees} degrees.`);
}

test.each([FIRST, 0, DOOR / 3, DOOR / 2])(
  'from all sides he gets to both rails and runs neither through the stairs nor through the house: %d',
  (way) => {
    for (const side of [-1, 1]) {
      const { x, z } = placeAt(way, { aside: side * 1.1, out: 2 });
      for (const degrees of SIDES) {
        const all = run(degrees, way, side);
        expect(all.at(-1)).toMatchObject({ x: expect.closeTo(x), z: expect.closeTo(z) });
        for (const him of all) expect(floorAt(way, him)).toBeLessThan(FOOT);
      }
    }
  },
);

test('whoever stands on them first runs down the steps', () => {
  const at = placeAt(0, { aside: 0.2, out: 0.4 });
  let him: Walker = { ...STILL, ...at, y: floorAt(0, at) };
  const heights = [him.y];
  for (let i = 0; i < 2 * SECOND; i++) {
    ({ him } = come(him, 0, { aside: -1.1, out: 2 }, 0));
    heights.push(him.y);
  }
  expect(heights[0]).toBeGreaterThan(1);
  expect(heights.at(-1)).toBeCloseTo(0);
  // He never falls, also not from step to step.
  for (const [i, y] of heights.entries()) expect((heights[i - 1] ?? y) - y).toBeLessThan(0.15);
});
