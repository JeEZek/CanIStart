import { expect, test } from 'vitest';
import { STEP_SECONDS } from '../core/steps.ts';
import { type Land, standAt, walk } from '../core/walk.ts';
import { heightAt, START } from './map.ts';
import { TRAIL_POINTS } from './trail.ts';

test('the trail passes the start and ends far behind it', () => {
  const ways = TRAIL_POINTS.map(({ x, z }) => Math.hypot(x - START.x, z - START.z));
  expect(Math.min(...ways)).toBeLessThan(0.3);
  expect(TRAIL_POINTS.at(-1)?.z).toBeLessThan(-46);
});

test('it is a soft line without corners', () => {
  for (let i = 2; i < TRAIL_POINTS.length; i++) {
    const [a, b, c] = TRAIL_POINTS.slice(i - 2, i + 1);
    if (!a || !b || !c) continue;
    const turn = b.clone().sub(a).angleTo(c.clone().sub(b));
    expect(turn, `${b.x}, ${b.z}`).toBeLessThan(0.35);
  }
});

test('nobody has to jump or to swim on it', () => {
  const land: Land = { heightAt };
  let visitor = standAt(START.x, START.z, land);
  const ahead = TRAIL_POINTS.filter(({ z }) => z < START.z && z > -44);
  for (const { x, z } of ahead)
    for (let second = 0; Math.hypot(x - visitor.x, z - visitor.z) > 0.4; second += STEP_SECONDS) {
      expect(second, `${x}, ${z}`).toBeLessThan(2);
      const away = Math.hypot(x - visitor.x, z - visitor.z);
      const wish = { right: (x - visitor.x) / away, ahead: (visitor.z - z) / away, jump: false };
      visitor = walk(visitor, wish, land);
      expect(visitor.y).toBeGreaterThan(0);
    }
});
