import { expect, test } from 'vitest';
import { groundAt, HILL } from '../map.ts';
import { shadeLand } from './shade.ts';
import { digSoil, soilAt } from './soil.ts';

const soil = digSoil();
/** A tree on the flat land and one on the side of the hill that looks away from the sun. */
const [tree, onHill] = [
  { x: -10, z: 40, radius: 0.3 },
  { x: HILL.x + 5, z: HILL.z - 3, radius: 0.3 },
];
const shade = shadeLand(soil, [tree, onHill]);

test('the shadow of a tree falls to the right and to the back, away from the sun', () => {
  expect(soilAt(shade, tree.x + 3.6, tree.z - 1.8)).toBeGreaterThan(0.8);
  expect(soilAt(shade, tree.x - 3.6, tree.z + 1.8)).toBe(0);
  expect(soilAt(shade, tree.x + 1.8, tree.z + 3.6)).toBe(0);
});

test('it is longer where the ground goes down', () => {
  const longAt = ({ x, z }: typeof tree) => {
    let long = 0;
    for (let far = 0; far < 12; far += 0.2)
      if (soilAt(shade, x + far * 0.893, z - far * 0.45) > 0.3) long = far;
    return long;
  };
  expect(groundAt(onHill.x + 5, onHill.z - 2.5)).toBeLessThan(groundAt(onHill.x, onHill.z) - 1);
  expect(longAt(tree)).toBeGreaterThan(5);
  expect(longAt(onHill)).toBeGreaterThan(longAt(tree) + 1);
});
