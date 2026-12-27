import { expect, test } from 'vitest';
import { STEP_SECONDS } from '../core/steps.ts';
import { type Land, standAt, walk } from '../core/walk.ts';
import { HALF, HOUSES, heightAt, isInside, type Point, START } from './map.ts';
import { fromRoads, PATHS, ROADS } from './roads.ts';
import { fromSquare } from './square.ts';

const ALL = Object.entries(ROADS);
const between = (one: Point, other: Point) => Math.hypot(one.x - other.x, one.z - other.z);

test('the first road passes the start and ends on the square', () => {
  const { points } = ROADS.toSquare;
  expect(Math.min(...points.map((point) => between(point, START)))).toBeLessThan(0.3);
  expect(fromSquare(points.at(-1)?.x ?? 99, points.at(-1)?.z ?? 99)).toBeLessThan(0);
});

test('another one leads to the painted sky at the back of the world', () => {
  expect(ROADS.toSky.points.at(-1)?.z).toBeLessThan(-46);
});

test('four or five roads leave the square, and all others leave one of them', () => {
  const ends = ALL.map(([name, { points }]) => ({ name, ends: [points[0], points.at(-1)] }));
  const atSquare = ends.filter((road) =>
    road.ends.some((end) => end && fromSquare(end.x, end.z) < 0),
  );
  expect(atSquare.length).toBeGreaterThanOrEqual(4);
  expect(atSquare.length).toBeLessThanOrEqual(5);
  for (const road of ends.filter((one) => !atSquare.includes(one))) {
    const others = ALL.filter(([name]) => name !== road.name).flatMap(([, { points }]) => points);
    const nearest = road.ends.map((end) =>
      end ? Math.min(...others.map((point) => between(point, end))) : 99,
    );
    expect(Math.min(...nearest), road.name).toBeLessThan(1.5);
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

test('no house stands on a road, but from its door in the village a path leads to one', () => {
  for (const { x, z } of HOUSES) {
    const roads = ALL.flatMap(([, { wide, points }]) =>
      points.map((point) => between(point, { x, z }) - wide),
    );
    expect(Math.min(...roads), `${x}, ${z}`).toBeGreaterThan(1.7);
  }
  expect(PATHS.length).toBeGreaterThan(HOUSES.length / 2);
  for (const { points } of PATHS) {
    const { x, z } = points.at(-1) ?? START;
    const roads = ALL.flatMap(([, road]) => road.points.map((point) => between(point, { x, z })));
    expect(Math.min(...roads, Math.abs(fromSquare(x, z)))).toBeLessThan(0.3);
  }
});

test('a point beside a road knows how far it is', () => {
  expect(fromRoads(START.x, START.z)).toBeLessThan(-0.9);
  expect(fromRoads(START.x + 3, START.z)).toBeCloseTo(3 - ROADS.toSquare.wide, 0);
});
