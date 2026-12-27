import { expect, test } from 'vitest';
import { STEP_SECONDS } from '../core/steps.ts';
import { type Land, standAt, walk } from '../core/walk.ts';
import { HALF, HOUSES, heightAt, isInside, type Point, START } from './map.ts';
import { fromRoads, ROADS } from './roads.ts';

const ALL = Object.entries(ROADS);
const between = (one: Point, other: Point) => Math.hypot(one.x - other.x, one.z - other.z);

test('the trail passes the start and ends far behind it', () => {
  const { points } = ROADS.trail;
  expect(Math.min(...points.map((point) => between(point, START)))).toBeLessThan(0.3);
  expect(points.at(-1)?.z).toBeLessThan(-46);
});

test('whoever leaves the trail for the meadow comes back to it', () => {
  const { points } = ROADS.overMeadow;
  for (const end of [points[0], points.at(-1)]) {
    const ways = ROADS.trail.points.map((point) => between(point, end ?? START));
    expect(Math.min(...ways)).toBeLessThan(0.3);
  }
});

test.each(ALL)('%s is a soft line without corners inside of the land', (_, { points }) => {
  for (let i = 2; i < points.length; i++) {
    const [a, b, c] = points.slice(i - 2, i + 1);
    if (!a || !b || !c) continue;
    const turn = b.clone().sub(a).angleTo(c.clone().sub(b));
    expect(turn, `${b.x}, ${b.z}`).toBeLessThan(0.35);
    expect(isInside(b.x, b.z)).toBe(true);
  }
});

test.each(ALL)('nobody has to jump or to swim on %s', (_, { points }) => {
  const land: Land = { heightAt, obstacles: [] };
  const [first = START, ...others] = points.filter(({ z }) => Math.abs(z) < HALF - 4);
  let visitor = standAt(first.x, first.z, land);
  for (const { x, z } of others)
    for (let second = 0; Math.hypot(x - visitor.x, z - visitor.z) > 0.4; second += STEP_SECONDS) {
      expect(second, `${x}, ${z}`).toBeLessThan(2);
      const away = Math.hypot(x - visitor.x, z - visitor.z);
      const wish = { right: (x - visitor.x) / away, ahead: (visitor.z - z) / away, jump: false };
      visitor = walk(visitor, wish, land);
      expect(visitor.y).toBeGreaterThan(0);
    }
});

test('no house stands on a road', () => {
  for (const { x, z } of HOUSES) {
    const roads = ALL.flatMap(([, { wide, points }]) =>
      points.map((point) => between(point, { x, z }) - wide),
    );
    expect(Math.min(...roads), `${x}, ${z}`).toBeGreaterThan(1.7);
  }
});

test('a point beside a road knows how far it is', () => {
  expect(fromRoads(START.x, START.z)).toBeLessThan(-0.6);
  expect(fromRoads(START.x + 3, START.z)).toBeCloseTo(3 - ROADS.trail.wide, 0);
});
