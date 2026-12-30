import { expect, test } from 'vitest';
import { readModels } from '../../tests/models.ts';
import { type Circle, STILL } from '../core/walk.ts';
import { STANDS } from '../world/camera.ts';
import { plantForest } from '../world/forest.ts';
import { HALF, HILL, HOUSES, heightAt, type Point, SQUARE, START } from '../world/map.ts';
import { fromRoads, ROADS } from '../world/roads.ts';
import { fromSquare } from '../world/square.ts';
import { BEHIND, canRead, isInPicture } from '../world/views.ts';
import { AT_THE_LAKE, EXTRAS_LOOKS, EXTRAS_ROOM, IN_THE_FOREST } from './extras.ts';
import { PLACES, placeThings, ROOM } from './places.ts';

const HOUSE_ROOM = 2.6;
const HILL_ROOM = 4.5;
/** So high is the roof of a house. */
const ROOF = 3.3;
/** Farther from the camera than this a broken thing is small. */
const FAR = 30;

/** Every place on a road, about one meter from one to the next. */
const ON_ROADS = Object.values(ROADS)
  .flatMap(({ points }) => points.filter((_, i) => i % 2 === 0))
  .filter(({ z }) => z < START.z);
const between = (one: Point, other: Point) => Math.hypot(one.x - other.x, one.z - other.z);

function expectRoom(all: readonly Circle[]): void {
  all.forEach((one, i) => {
    for (const other of all.slice(i + 1)) {
      const away = Math.hypot(one.x - other.x, one.z - other.z);
      expect(away, `${one.x}, ${one.z} and ${other.x}, ${other.z}`).toBeGreaterThan(
        one.radius + other.radius,
      );
    }
  });
}

test('things, jokes and houses do not stand in each other', () => {
  const houses = HOUSES.map(({ x, z }) => ({ x, z, radius: HOUSE_ROOM }));
  expectRoom([...ROOM, ...IN_THE_FOREST, ...houses, { ...HILL, radius: HILL_ROOM }]);
  expectRoom(AT_THE_LAKE);
});

test('only the salmon stands in the water', () => {
  for (const place of Object.values(PLACES))
    expect(heightAt(place.x, place.z) > 0).toBe(place !== PLACES.salmon);
});

test('the jokes of the forest stand on dry land', () => {
  for (const { x, z } of IN_THE_FOREST) expect(heightAt(x, z)).toBeGreaterThan(0.3);
});

test('it is nearly flat under every thing', () => {
  for (const { x, z, radius } of ROOM.filter((place) => place !== PLACES.salmon)) {
    const heights = Array.from({ length: 24 }, (_, i) => {
      const away = radius * (i % 2 ? 0.9 : 0.5);
      return heightAt(x + Math.cos(i) * away, z + Math.sin(i) * away);
    });
    expect(Math.max(...heights) - Math.min(...heights), `${x}, ${z}`).toBeLessThan(1);
  }
});

test('nobody has to run far for the first thing, and all others lie around the square', () => {
  expect(between(PLACES.hand, START)).toBeGreaterThan(10);
  expect(between(PLACES.hand, START)).toBeLessThan(14);
  for (const place of ROOM) expect(between(place, SQUARE)).toBeLessThan(36);
});

test('every thing stands near a road, and none of them near to another one', () => {
  ROOM.forEach((place, i) => {
    expect(fromRoads(place.x, place.z), `${place.x}, ${place.z}`).toBeLessThan(
      place === PLACES.salmon ? 15 : 7,
    );
    for (const other of ROOM.slice(i + 1)) expect(between(place, other)).toBeGreaterThan(12.5);
  });
});

test('somebody on a road never sees more than two broken things at the same time', () => {
  for (const at of ON_ROADS) {
    const seen = ROOM.filter((place) => isInPicture(at, place, FAR));
    expect(seen.length, `${at.x}, ${at.z}`).toBeLessThanOrEqual(2);
  }
});

test('from the roads one can read what stands at every thing and at every joke', () => {
  const [whale, , beach] = AT_THE_LAKE;
  for (const place of [...ROOM, ...EXTRAS_ROOM].filter((one) => one !== whale))
    expect(
      ON_ROADS.some((at) => canRead(at, place)),
      `${place.x}, ${place.z}`,
    ).toBe(true);
  // He lives far out in the lake, so one has to go down to the beach. His word is large, one reads it from there.
  expect(whale && beach && isInPicture(beach, whale, 24)).toBe(true);
});

test('and no tree hides it', () => {
  const { trees } = plantForest([...ROOM, ...EXTRAS_ROOM], EXTRAS_LOOKS);
  for (const at of ON_ROADS)
    for (const place of [...ROOM, ...EXTRAS_ROOM].filter((one) => canRead(at, one))) {
      const eye = { x: at.x, z: at.z + BEHIND };
      const long = between(eye, place);
      for (const tree of trees) {
        const part =
          ((tree.x - eye.x) * (place.x - eye.x) + (tree.z - eye.z) * (place.z - eye.z)) / long ** 2;
        if (part < 0 || part > 1) continue;
        const on = { x: eye.x + (place.x - eye.x) * part, z: eye.z + (place.z - eye.z) * part };
        expect(between(tree, on), `${at.x}, ${at.z}: ${place.x}, ${place.z}`).toBeGreaterThan(1.1);
      }
    }
});

test('no house stands between the camera and somebody on a road', () => {
  for (const { x, z } of ON_ROADS)
    for (const house of HOUSES) {
      const before = house.z - z;
      // Farther away from him the camera looks over the roof.
      const isBetween = before > 1 && before < ((ROOF - 0.5) * BEHIND) / STANDS.high;
      expect(isBetween && Math.abs(house.x - x) < 1.6, `${x}, ${z}`).toBe(false);
    }
});

test('the square stays free, only the professor stands in its middle', () => {
  const { obstacles } = plantForest([...ROOM, ...EXTRAS_ROOM], EXTRAS_LOOKS);
  for (const { x, z } of [...obstacles, ...EXTRAS_ROOM])
    expect(fromSquare(x, z), `${x}, ${z}`).toBeGreaterThan(0);
});

test('everything lies ahead of the visitor and inside of the land', () => {
  for (const { x, z } of [...ROOM, ...EXTRAS_ROOM]) {
    expect(z).toBeLessThan(START.z);
    expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThan(HALF - 3);
  }
});

test('nobody takes a joke for a part of the thing beside it', () => {
  for (const joke of EXTRAS_ROOM)
    for (const { x, z } of ROOM)
      expect(Math.hypot(joke.x - x, joke.z - z), `${joke.x}, ${joke.z}`).toBeGreaterThan(10);
});

test('every joke stands alone', () => {
  EXTRAS_ROOM.forEach((joke, i) => {
    for (const other of EXTRAS_ROOM.slice(i + 1))
      expect(between(joke, other), `${joke.x}, ${joke.z}`).toBeGreaterThan(6.5);
  });
});

test('Kirill gets to every thing, although some of them need a while until they are repaired', async () => {
  // The signs are written on a canvas. Nobody reads them here.
  Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => null }) } });
  const things = placeThings(await readModels());
  for (const _ of things.all) things.finishNearest(STILL);
  for (let i = 0; i < 10 * 60; i++) things.step(STILL);
  expect(things.done).toEqual(things.all.map(() => true));
});
