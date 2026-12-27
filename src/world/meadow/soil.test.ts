import { expect, test } from 'vitest';
import { BAY, HOUSES, LAKE, SQUARE } from '../map.ts';
import { ROADS } from '../roads.ts';
import { digSoil, soilAt } from './soil.ts';

/** Something has a floor of its own, like the road of the car, and it may be turned. */
const FLOORS = [
  { x: 17.5, z: 18, turn: 0, wide: 10, deep: 2.3 },
  { x: -9, z: -25.7, turn: 0, wide: 3.6, deep: 2.6 },
  { x: 9.22, z: -32.3, turn: -0.96, wide: 3.6, deep: 4.2 },
];
const { grass } = digSoil(FLOORS);

test('no grass grows on the roads and the square, in the lake and in the houses', () => {
  const roads = Object.values(ROADS).flatMap(({ points }) => points);
  const places = [...roads.filter(({ z }) => Math.abs(z) < 47), SQUARE, ...HOUSES, LAKE, BAY];
  for (const { x, z } of places) expect(soilAt(grass, x, z), `${x}, ${z}`).toBe(0);
});

test('no grass grows through a floor', () => {
  for (const { x, z, turn, wide, deep } of FLOORS)
    for (const across of [-0.5, -0.2, 0, 0.3, 0.5])
      for (const along of [-0.5, 0, 0.5]) {
        const right = across * wide * Math.cos(turn) + along * deep * Math.sin(turn);
        const near = along * deep * Math.cos(turn) - across * wide * Math.sin(turn);
        expect(soilAt(grass, x + right, z + near), `${x}, ${z}`).toBe(0);
      }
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
