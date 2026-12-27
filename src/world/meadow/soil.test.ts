import { expect, test } from 'vitest';
import { BAY, HOUSES, LAKE } from '../map.ts';
import { TRAIL_POINTS } from '../trail.ts';
import { digSoil, soilAt } from './soil.ts';

const { grass } = digSoil();

test('no grass grows on the trail, in the lake and in the houses', () => {
  const places = [...TRAIL_POINTS.filter(({ z }) => Math.abs(z) < 47), ...HOUSES, LAKE, BAY];
  for (const { x, z } of places) expect(soilAt(grass, x, z), `${x}, ${z}`).toBe(0);
});

test('beside them it grows', () => {
  for (const [x, z] of [
    [17.5, 15.5],
    [-9, -22.5],
    [9, -29],
    [-4, 38],
  ] as const)
    expect(soilAt(grass, x, z)).toBeGreaterThan(0.9);
});
