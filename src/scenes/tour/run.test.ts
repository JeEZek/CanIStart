import { beforeAll, expect, test } from 'vitest';
import { readModels } from '../../../tests/models.ts';
import { type Land, standAt, type Walker, walk } from '../../core/walk.ts';
import { plantForest } from '../../world/forest.ts';
import { heightAt, isInside, START } from '../../world/map.ts';
import { EXTRAS_LOOKS, EXTRAS_ROOM, placeExtras } from '../extras.ts';
import { PLACES, placeThings, ROOM } from '../places.ts';
import { createRun } from './run.ts';
import { WAY } from './way.ts';

const models = await readModels();
const STEPS_PER_SECOND = 60;
const LONGEST = 120 * STEPS_PER_SECOND;

/** Runs until he has arrived and returns every step of his way. */
function follow(land: Land, trail: Parameters<typeof createRun>[0], meet = (_: Walker) => {}) {
  const run = createRun(trail);
  const way = [standAt(START.x, START.z, land)];
  let jumps = 0;
  for (let walker = way[0]; walker && way.length < LONGEST; ) {
    const wish = run(walker);
    if (!wish) break;
    jumps += Number(wish.jump);
    walker = walk(walker, wish, land);
    meet(walker);
    way.push(walker);
  }
  return { way, jumps, last: way.at(-1) ?? standAt(0, 0, land) };
}

beforeAll(() => {
  // The signs are written on a canvas. Nobody reads them here.
  Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => null }) } });
});

test('he gets from the start once around the square past everything that is broken', () => {
  const things = placeThings(models);
  const extras = placeExtras(models);
  const land: Land = {
    heightAt: (x, z) => Math.max(heightAt(x, z), things.floorAt(x, z)),
    obstacles: [
      ...plantForest([...ROOM, ...EXTRAS_ROOM], EXTRAS_LOOKS).obstacles,
      ...things.obstacles,
      ...extras.obstacles,
    ],
  };
  const { way, jumps, last } = follow(land, WAY, things.step);
  const end = WAY.at(-1) ?? START;
  expect(Math.hypot(last.x - end.x, last.z - end.z)).toBeLessThan(1);
  expect(way.length / STEPS_PER_SECOND).toBeGreaterThan(60);
  expect(way.length / STEPS_PER_SECOND).toBeLessThan(90);
  expect(jumps).toBeGreaterThan(5);
  expect(way.every(({ x, z }) => isInside(x, z))).toBe(true);
  for (const place of ROOM) {
    const nearest = Math.min(...way.map((step) => Math.hypot(step.x - place.x, step.z - place.z)));
    // The salmon swims in the middle of the lake, and he only runs along its shore.
    expect(nearest).toBeLessThan(place === PLACES.salmon ? 13 : 10);
  }
  // Nothing but the robot may end his run, so there must still be something to repair.
  expect(things.done).toContain(false);
});

test.each([0, 0.4, -0.4])('he gets around a wide tree in the middle of his way', (x) => {
  const land: Land = { heightAt: () => 0, obstacles: [{ x, z: START.z - 8, radius: 1.5 }] };
  const { last } = follow(land, [START, { x: 0, z: START.z - 20 }]);
  expect(last.z).toBeLessThan(START.z - 18.9);
});
