import { expect, test } from 'vitest';
import { arrowAt, COPIED_FROM, COPIED_UNTIL, countAt, sinceClick, startOf } from './copied.ts';
import { WORLDS } from './pictures/list.ts';

const starts = WORLDS.map((_, world) => startOf(world));

test('one world comes after the other, until there are 99 more', () => {
  expect(countAt(COPIED_FROM - 0.01)).toBe(0);
  expect(countAt(COPIED_FROM)).toBe(1);
  expect(countAt(COPIED_UNTIL)).toBe(99);
  expect(countAt(1000)).toBe(99);
  expect(new Set(starts).size).toBe(99);
  expect(Math.min(...starts)).toBe(COPIED_FROM);
  expect(Math.max(...starts)).toBe(COPIED_UNTIL);
});

test('they come faster and faster', () => {
  const [first = 0, middle = 0, last = 0] = [10, 50, 90].map((count) => {
    const at = [...starts].sort((one, other) => one - other);
    return (at[count] ?? 0) - (at[count - 9] ?? 0);
  });
  expect(first).toBeGreaterThan(middle);
  expect(middle).toBeGreaterThanOrEqual(last);
});

test('the arrow is there when a world comes, over the middle of its land', () => {
  WORLDS.forEach(([, x, z], world) => {
    const arrow = arrowAt(startOf(world) - 0.0001);
    expect(arrow.x, `${world}`).toBeCloseTo(x, 0);
    expect(z - arrow.z, `${world}`).toBeCloseTo(46, 0);
  });
  // Before the first one and after the last one it waits there.
  expect(arrowAt(0)).toEqual(arrowAt(COPIED_FROM));
  expect(arrowAt(1000)).toEqual(arrowAt(COPIED_UNTIL));
});

test('it presses only for the first ones', () => {
  expect(sinceClick(COPIED_FROM - 0.01)).toBe(-1);
  expect(sinceClick(COPIED_FROM + 0.2)).toBeCloseTo(0.2);
  expect(sinceClick(COPIED_UNTIL)).toBeGreaterThan(1);
});

test('our own world has room between the others', () => {
  for (const [picture, x, z] of WORLDS)
    expect(Math.abs(x) > 96 || z < -48, `${picture} at ${x}, ${z}`).toBe(true);
});
