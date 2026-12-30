import { expect, test } from 'vitest';
import type { Deed } from '../../../core/act.ts';
import { STILL } from '../../../core/walk.ts';
import { createPose, type Pose } from '../pose.ts';
import { cheers } from './cheers.ts';
import { ducks } from './ducks.ts';
import type { ShowDeed } from './index.ts';
import { scoops } from './scoops.ts';

function show(deed: ShowDeed, name: Deed, part: number): Pose {
  const pose = createPose();
  deed(pose, { deed: name, walker: STILL, part }, 0);
  return pose;
}

test('he bends down to the water with both hands, and at the end they are over his head', () => {
  const [low, high] = [show(scoops, 'scoops', 0), show(scoops, 'scoops', 1)];
  expect(low.hips.lean + low.chest.lean).toBeGreaterThan(1);
  expect(high.hips.lean + high.chest.lean).toBeLessThan(0);
  for (const { arm } of [high.left, high.right]) expect(arm).toBeCloseTo(Math.PI, 1);
});

test('the water throws him back, and then he stands again', () => {
  expect(show(ducks, 'ducks', 1).hips.lean).toBeLessThan(-0.4);
  expect(Math.abs(show(ducks, 'ducks', 0).hips.lean)).toBeLessThan(0.1);
});

test('when he is happy, both arms are up', () => {
  const { left, right } = show(cheers, 'cheers', 1);
  expect(Math.min(left.arm, right.arm)).toBeGreaterThan(2);
});
