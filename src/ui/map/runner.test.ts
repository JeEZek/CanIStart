import { expect, test } from 'vitest';
import { STEP_SECONDS } from '../../core/steps.ts';
import { STILL } from '../../core/walk.ts';
import { frameOf, HEIGHT, type Spot, WIDTH } from './plan.ts';
import { createRunner } from './runner.ts';

const HALF = 48;
const frame = frameOf(HALF);
const MIDDLE = frame({ x: 0, z: 0 });

test('he is where he is in the world, and he only runs when he runs there', () => {
  const runner = createRunner(HALF, [MIDDLE]);
  const him = { ...STILL, x: 20, z: -20 };
  runner.step(him);
  expect(runner.at(1)?.spot).toEqual(frame(him));
  expect(runner.at(1)?.isRunning).toBe(false);
  runner.step({ ...him, speedZ: -5 });
  expect(runner.at(1)?.isRunning).toBe(true);
});

test('his head keeps away from a drawing, on the side on which he is', () => {
  const runner = createRunner(HALF, [MIDDLE]);
  runner.step({ ...STILL, x: 1, z: 1 });
  const [x, y] = runner.at(1)?.spot ?? MIDDLE;
  expect(x).toBeGreaterThan(MIDDLE[0]);
  expect(y).toBeGreaterThan(MIDDLE[1]);
  expect(Math.hypot(x - MIDDLE[0], y - MIDDLE[1])).toBeGreaterThan(25);
});

test('he goes around a drawing and does not jump over it', () => {
  const runner = createRunner(HALF, [MIDDLE]);
  let before: Spot | null = null;
  for (let x = -20; x <= 20; x += 0.09) {
    runner.step({ ...STILL, x, z: 0.1 });
    const { spot } = runner.at(1) ?? { spot: [0, 0] };
    if (before) expect(Math.hypot(spot[0] - before[0], spot[1] - before[1])).toBeLessThan(6);
    before = [spot[0], spot[1]];
  }
});

test('whoever runs away from the world stays on the paper', () => {
  const runner = createRunner(HALF, []);
  for (const [x, z] of [
    [90, 0],
    [0, 90],
    [-90, -90],
  ] as const) {
    runner.step({ ...STILL, x, z });
    const [right, down] = runner.at(1)?.spot ?? [-1, -1];
    expect(right).toBeGreaterThan(0);
    expect(right).toBeLessThan(WIDTH);
    expect(down).toBeGreaterThan(0);
    expect(down).toBeLessThan(HEIGHT);
  }
});

test('between two steps he is between two places, and he turns the shorter way', () => {
  const runner = createRunner(HALF, []);
  runner.step({ ...STILL, x: 0, turn: 3.1 });
  runner.step({ ...STILL, x: 1, turn: -3.1, way: 1 });
  const now = runner.at(0.5);
  expect(now?.spot[0]).toBeCloseTo((MIDDLE[0] + frame({ x: 1, z: 0 })[0]) / 2);
  expect(now?.turn).toBeCloseTo(Math.PI);
  expect(now?.way).toBeCloseTo(0.5);
  expect(now?.seconds).toBeCloseTo(1.5 * STEP_SECONDS);
});
