import { describe, expect, test } from 'vitest';
import { NO_WISH, type Wish } from './input.ts';
import { STEP_SECONDS } from './steps.ts';
import { type Circle, JUMP_SPEED, type Land, standAt, type Walker, walk } from './walk.ts';

const RIGHT: Wish = { ...NO_WISH, right: 1 };
const MOST = JUMP_SPEED * STEP_SECONDS + 1e-9;

/** A row along Z, so nobody gets around it. */
const row = (one: Omit<Circle, 'x' | 'z'>): Land => ({
  heightAt: () => 0,
  obstacles: Array.from({ length: 41 }, (_, i) => ({ ...one, x: 0, z: (i - 20) * 0.2 })),
});
const one = (circle: Partial<Circle>): Land => ({
  heightAt: () => 0,
  obstacles: [{ x: 0, z: 0, radius: 0.8, top: 0.5, ...circle }],
});

/** He runs to the right from `x` and jumps when he is at one of these places. Returns every step. */
function run(land: Land, x: number, jumps: readonly number[], steps = 120, wish = RIGHT): Walker[] {
  let him = standAt(x, 0, land);
  const left = [...jumps];
  return Array.from({ length: steps }, () => {
    const jump = him.x >= (left[0] ?? Number.POSITIVE_INFINITY);
    if (jump) left.shift();
    him = walk(him, { ...wish, jump }, land);
    return him;
  });
}

/** No step may put him somewhere else at once, and he is never inside of something. */
function expectHonest(steps: readonly Walker[], { obstacles }: Land): void {
  steps.slice(1).forEach((now, i) => {
    const before = steps[i] ?? now;
    expect(now.y - before.y).toBeLessThanOrEqual(MOST);
    expect(Math.hypot(now.x - before.x, now.z - before.z)).toBeLessThan(0.2);
  });
  for (const { x, y, z } of steps)
    for (const circle of obstacles)
      if (y < (circle.top ?? Number.POSITIVE_INFINITY))
        expect(Math.hypot(x - circle.x, z - circle.z)).toBeGreaterThan(circle.radius);
}

describe('a fence', () => {
  const fence = row({ radius: 0.05, top: 0.46 });

  test('stops whoever runs against it', () => {
    expect(run(fence, -3, []).at(-1)?.x).toBeLessThan(-0.3);
  });

  test.each([-2.6, -2, -1.5, -1, -0.5])('is jumped over from %d m before it', (from) => {
    const steps = run(fence, -4, [from]);
    expect(steps.at(-1)?.x).toBeGreaterThan(1);
    expect(steps.at(-1)?.y).toBe(0);
    expectHonest(steps, fence);
  });

  test('without its height it goes up for ever', () => {
    expect(run(row({ radius: 0.05 }), -3, [-1, -0.4]).at(-1)?.x).toBeLessThan(-0.3);
  });

  test('whoever only jumps beside it comes down on his side', () => {
    const steps = run(fence, -0.36, [-0.36], 60, NO_WISH);
    expect(steps.at(-1)).toMatchObject({ y: 0, rise: 0 });
    expect(steps.at(-1)?.x).toBeLessThan(-0.3);
  });
});

describe('something flat', () => {
  const table = one({ isFlat: true });

  test('carries whoever jumps on it, and he can jump from there again', () => {
    const steps = run(table, -4, [-2.8], 60);
    const up = steps.findIndex(({ y, rise }) => y === 0.5 && rise === 0);
    expect(up).toBeGreaterThan(0);
    let him = steps[up] as Walker;
    for (let i = 0; i < 60; i++) him = walk(him, NO_WISH, table);
    expect(him.y).toBe(0.5);
    expect(walk(him, { ...NO_WISH, jump: true }, table).rise).toBe(JUMP_SPEED);
  });

  test('also carries whoever only stands on its edge with half a foot', () => {
    const him = walk({ ...standAt(0.85, 0, table), y: 0.5 }, NO_WISH, table);
    expect(him).toMatchObject({ x: 0.85, y: 0.5, rise: 0 });
  });

  test('whoever runs on falls down on its other side', () => {
    const steps = run(table, -4, [-2.8]);
    expect(steps.some(({ y, rise }) => y === 0.5 && rise === 0)).toBe(true);
    expect(steps.at(-1)?.y).toBe(0);
    expect(steps.at(-1)?.x).toBeGreaterThan(1.2);
    expectHonest(steps, table);
  });

  test.each([0.6, 0.9, 1.3])(
    'he jumps right beside it and runs on, and so he gets up %d m',
    (top) => {
      const steps = run(one({ isFlat: true, top }), -1.3, [-1.25], 45);
      expect(steps.some(({ y, rise }) => y === top && rise === 0)).toBe(true);
    },
  );

  test('nobody gets up without a jump', () => {
    expect(Math.max(...run(one({ isFlat: true, top: 0.2 }), -3, []).map(({ y }) => y))).toBe(0);
  });
});

test.each([0, 0.2, -0.5, 0.79])('from something round he slips off, %d beside its middle', (z) => {
  const stone = one({});
  let him: Walker = { ...standAt(0.1, z, stone), y: 1 };
  const steps = Array.from({ length: 60 }, () => {
    him = walk(him, NO_WISH, stone);
    return him;
  });
  const slips = steps.filter(({ y }) => y === 0.5);
  expect(slips.length).toBeGreaterThan(0);
  // He never stands on it.
  for (const { rise } of slips) expect(rise).toBeLessThan(0);
  expect(him).toMatchObject({ y: 0, rise: 0 });
  expectHonest(steps, stone);
});
