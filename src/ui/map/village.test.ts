import { expect, test } from 'vitest';
import { frameOf, type Plan, type Point, type Spot } from './plan.ts';
import { drawVillage, findHomes, findTrees } from './village.ts';

const HALF = 48;
const at = frameOf(HALF);
const away = ([x, y]: Spot, [ox, oy]: Spot) => Math.hypot(x - ox, y - oy);

/** A tree every two meters, much more than there is room for on the paper. */
const everywhere = Array.from(
  { length: 49 * 49 },
  (_, i): Point => ({
    x: (i % 49) * 2 - HALF,
    z: Math.floor(i / 49) * 2 - HALF,
  }),
);
const plan: Plan = {
  half: HALF,
  lake: [
    { x: 20, z: -10 },
    { x: 34, z: -10 },
    { x: 30, z: 0 },
  ],
  square: [
    { x: -8, z: 0 },
    { x: 8, z: 0 },
    { x: 0, z: 9 },
  ],
  roads: [Array.from({ length: 20 }, (_, i) => ({ x: 0, z: 10 + i * 2 }))],
  ring: { x: 22, z: 23, radius: 4 },
  shop: { x: -4, z: -10 },
  lighthouse: { x: 21, z: -37 },
  houses: [
    { x: -22, z: 6 },
    { x: -10, z: -20 },
  ],
  trees: everywhere,
  tasks: [
    { x: -20, z: 6, name: 'pizza', text: 'Eat the pizza' },
    { x: 26, z: -2, name: 'salmon', text: 'Look at the salmon' },
  ],
};

test('no tree hides what has to be checked or a building, or stands on a road', () => {
  const trees = findTrees(plan, at);
  expect(trees.length).toBeGreaterThan(40);
  for (const { spot } of trees) {
    for (const task of plan.tasks) expect(away(spot, at(task))).toBeGreaterThan(28);
    for (const home of findHomes(plan, at)) expect(away(spot, home)).toBeGreaterThan(14);
    expect(away(spot, at(plan.shop))).toBeGreaterThan(18);
    expect(away(spot, at(plan.lighthouse))).toBeGreaterThan(20);
    for (const point of plan.roads.flat()) expect(away(spot, at(point))).toBeGreaterThan(10);
  }
});

test('the trees stand on the land and not inside of each other', () => {
  const spots = findTrees(plan, at).map(({ spot }) => spot);
  const [left, top] = at({ x: -HALF, z: -HALF });
  const [right, bottom] = at({ x: HALF, z: HALF });
  spots.forEach((spot, i) => {
    expect(spot[0]).toBeGreaterThan(left);
    expect(spot[0]).toBeLessThan(right);
    expect(spot[1]).toBeGreaterThan(top);
    expect(spot[1]).toBeLessThan(bottom);
    for (const other of spots.slice(0, i)) expect(away(spot, other)).toBeGreaterThan(11);
  });
});

test('a house that would lie under a drawing is left out', () => {
  expect(findHomes(plan, at)).toEqual([at({ x: -10, z: -20 })]);
});

test('what is nearer to the camera is drawn later, so it covers what is behind it', () => {
  const drawn = drawVillage(plan, at);
  const lighthouse = drawn.indexOf('M-15 44L-10-22H10L15 44Z');
  const shop = drawn.indexOf('COFF33');
  expect(lighthouse).toBeGreaterThan(0);
  expect(shop).toBeGreaterThan(lighthouse);
});
