import { expect, test } from 'vitest';
import type { Wish } from '../core/input.ts';
import { type Land, standAt, type Walker, walk } from '../core/walk.ts';
import { HALF, heightAt, isInside, START, WALL_THICK } from '../world/map.ts';
import { flyHome, isAstray, wayOutside } from './astray.ts';
import { besideOf } from './host.ts';

const land: Land = { heightAt, obstacles: [] };
const TO_US: Wish = { right: 0, ahead: -1, jump: false };
const AHEAD: Wish = { right: 0, ahead: 1, jump: false };

/** He runs until the robot comes, at most ten seconds, and says how far away from the world he is. */
function runAway(visitor: Walker, wish: Wish): number | null {
  let way = 0;
  for (let i = 0; i < 600; i++) {
    const before = visitor;
    visitor = walk(visitor, wish, land);
    way = wayOutside(way, before, visitor);
    if (isAstray(way, visitor)) return visitor.z - HALF;
  }
  return null;
}

test('the robot comes when somebody has run about fifteen steps away from the world', () => {
  const far = runAway(standAt(START.x, START.z, land), TO_US);
  expect(far).toBeGreaterThan(7);
  expect(far).toBeLessThan(9);
});

test('he leaves everybody in peace who is inside or comes back in time', () => {
  expect(runAway(standAt(0, 20, land), AHEAD)).toBeNull();
  const outside = { ...standAt(0, HALF + 2, land), way: 7 };
  const inside = { ...standAt(0, HALF - 1, land), way: 9 };
  expect(wayOutside(6, outside, inside)).toBe(0);
});

test('he throws him in a high arc back to the trail', () => {
  const from = { ...standAt(3, HALF + 8, land), way: 40 };
  const flight = Array.from({ length: 101 }, (_, i) => flyHome(from, i / 100, land));
  expect(flight[0]).toMatchObject({ x: 3, y: from.y, z: from.z, rise: 0 });
  expect(Math.max(...flight.map(({ y }) => y))).toBeGreaterThan(4);
  expect(flight[100]).toMatchObject({ x: START.x, z: START.z, rise: 0, way: 40 });
  const ways = flight.map(({ z }) => z);
  expect(ways).toEqual([...ways].sort((a, b) => b - a));
});

test('he comes at once when somebody wants to go around the corner', () => {
  expect(isAstray(0.1, standAt(HALF + 2, HALF - 0.1, land))).toBe(true);
  expect(isAstray(0.1, standAt(HALF + 2, HALF + 0.1, land))).toBe(false);
  expect(isAstray(0, standAt(HALF - 2, HALF - 0.1, land))).toBe(false);
});

test('at the corners nobody flies through a wall, and the robot does not stand in one', () => {
  for (const side of [-1, 1])
    for (let x = HALF - 3; x < HALF + 8; x += 0.1)
      for (const z of [HALF - 0.1, HALF + 0.1, HALF + 1, HALF + 4]) {
        const from = standAt(side * x, z, land);
        if (isInside(from.x, z) || from.y > 0) continue;
        const { x: robotX, z: robotZ } = besideOf(from);
        expect(heightAt(robotX, robotZ), `${from.x}, ${z}`).toBeLessThan(1);
        for (let part = 0; part <= 1; part += 0.005) {
          const at = flyHome(from, part, land);
          const isInTheWall = Math.abs(Math.abs(at.x) - HALF - WALL_THICK / 2) < WALL_THICK / 2;
          expect(isInTheWall && at.z < HALF, `${from.x}, ${z}, ${part}`).toBe(false);
        }
      }
});
