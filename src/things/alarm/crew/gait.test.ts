import { expect, test } from 'vitest';
import { type Gait, RUNS, stride, WALKS } from './gait.ts';
import { createPose, LEG } from './pose.ts';

/** Where the ankle of his left foot is when he has come so far on his way, and how high. */
function ankleAt(way: number, gait: Gait, lean: number): { x: number; y: number } {
  const pose = createPose();
  const hips = stride(pose, way, gait, lean);
  // The joints are told from his body, which leans ahead.
  const thigh = pose.left.thigh - lean;
  const shin = thigh - pose.left.knee;
  return {
    x: way + Math.sin(thigh) * LEG.thigh + Math.sin(shin) * LEG.shin,
    y: hips - Math.cos(thigh) * LEG.thigh - Math.cos(shin) * LEG.shin,
  };
}

/** The heel may come up, but the toes stay where they are. */
const NEAR = { aside: 0.02, up: 0.1 };

test.each([
  ['runs', RUNS, 0.24],
  ['walks', WALKS, 0.12],
] as const)('when he %s the foot on the ground never slides', (_, gait, lean) => {
  const long = 2 * gait.step;
  for (let i = 0; i <= 40; i++) {
    const way = 5 * long + (i / 40) * gait.stands * long;
    const { x, y } = ankleAt(way, gait, lean);
    expect(Math.abs(x - 5 * long - gait.ahead)).toBeLessThan(NEAR.aside);
    expect(y).toBeLessThan(LEG.ankle + NEAR.up);
  }
});

test.each([
  ['running', RUNS],
  ['walking', WALKS],
] as const)('%s his feet never go through the ground and never leap', (_, gait) => {
  let last = ankleAt(0, gait, 0.1);
  for (let way = 0; way < 4; way += 0.02) {
    const now = ankleAt(way, gait, 0.1);
    expect(now.y).toBeGreaterThan(LEG.ankle - 0.01);
    expect(Math.hypot(now.x - last.x, now.y - last.y)).toBeLessThan(0.12);
    last = now;
  }
});
