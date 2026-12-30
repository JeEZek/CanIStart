import { expect, test } from 'vitest';
import { HALF, type Point } from '../map.ts';
import { digSoil, soilAt } from '../meadow/soil.ts';
import { ROADS } from '../roads.ts';
import { measureRoads } from './roadTimes.ts';

const { road } = digSoil();
const far = measureRoads((x, z) => soilAt(road, x, z) > 0.4);
const SIDE = Math.sqrt(far.length);
const farTo = ({ x, z }: Point) => {
  const at = (place: number) => Math.floor(((place + HALF) / (HALF * 2)) * SIDE);
  return far[at(z) * SIDE + at(x)] ?? Number.NaN;
};

test('the first road begins at the front edge, and on it one gets farther with every step', () => {
  const ways = ROADS.toSquare.points.filter((_, i) => i % 8 === 0).map(farTo);
  expect(ways[0]).toBeLessThan(2);
  expect(ways).toEqual(ways.toSorted((one, other) => one - other));
  expect(ways.at(-1)).toBeGreaterThan(30);
});

test('one gets to every road, and never on a way that is shorter than the straight line', () => {
  for (const { points } of Object.values(ROADS))
    for (const point of points.filter(({ z }) => Math.abs(z) < HALF - 1)) {
      const straight = Math.hypot(point.x + 0.6, point.z - HALF + 1);
      expect(farTo(point)).toBeLessThan(200);
      expect(farTo(point)).toBeGreaterThan(straight * 0.9 - 2);
    }
});

test('the soft edge of a road comes together with the road', () => {
  const [point] = ROADS.street.points.slice(10);
  if (!point) throw new Error('There is no street.');
  for (const side of [-1.4, 1.4])
    expect(farTo({ x: point.x + side, z: point.z }) - farTo(point)).toBeLessThan(1.5);
});
