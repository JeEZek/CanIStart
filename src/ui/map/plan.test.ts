import { expect, test } from 'vitest';
import { frameOf, HEIGHT, WIDTH } from './plan.ts';

const HALF = 48;
const frame = frameOf(HALF);

test('the corners of the land lie on the paper, with its yellow edge around them', () => {
  const [left, top] = frame({ x: -HALF, z: -HALF });
  const [right, bottom] = frame({ x: HALF, z: HALF });
  expect([left, top]).toEqual([10, 16]);
  expect(WIDTH - right).toBeCloseTo(10);
  expect(HEIGHT - bottom).toBeCloseTo(14);
});

test('the village in the middle is larger than the forest at the edge', () => {
  const widthOf = (from: number) => frame({ x: from + 5, z: 0 })[0] - frame({ x: from, z: 0 })[0];
  expect(widthOf(0)).toBeGreaterThan(widthOf(HALF - 5) * 2);
});

test('whoever goes on in one direction never comes back on the map', () => {
  let before = Number.NEGATIVE_INFINITY;
  for (let x = -HALF - 10; x <= HALF + 10; x++) {
    const [now] = frame({ x, z: 0 });
    expect(now).toBeGreaterThan(before);
    before = now;
  }
});
