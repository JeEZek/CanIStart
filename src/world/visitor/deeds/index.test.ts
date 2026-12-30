import { expect, test } from 'vitest';
import type { Act } from '../../../core/act.ts';
import { STEP_SECONDS } from '../../../core/steps.ts';
import { STILL } from '../../../core/walk.ts';
import { createPose, type Pose } from '../pose.ts';
import { createActing } from './index.ts';

const HANGS: Act = {
  deed: 'climbs',
  walker: {
    ...STILL,
    climb: {
      part: 0.1,
      edge: { x: 0, y: 0.86, z: 0.16 },
      goal: { x: 0, y: 0.86, z: 0.7 },
      from: { x: 0, y: 0, z: 0, part: 0 },
    },
  },
  part: 0.1,
};
const SLIDES: Act = { deed: 'slides', walker: STILL, part: 1 };

/** Shows what he does one after the other, so many pictures each, and returns every picture. */
function show(...deeds: readonly (readonly [Act | null, number])[]): Pose[] {
  const act = createActing();
  return deeds
    .flatMap(([deed, pictures]) => Array.from({ length: pictures }, () => deed))
    .map((deed) => {
      const pose = createPose();
      // The time stands still, so only the change from one deed to the next moves him.
      act(pose, deed, 0, STEP_SECONDS);
      return pose;
    });
}

test('he sits when he slides, and afterwards nothing of it is left', () => {
  const poses = show([SLIDES, 30], [null, 60]);
  expect(poses[29]?.body.high).toBeCloseTo(-0.2, 2);
  expect(poses.at(-1)).toEqual(createPose());
});

test('from one deed to the next he changes softly', () => {
  const poses = show([HANGS, 30], [SLIDES, 30]);
  const thighs = poses.map(({ left }) => left.thigh);
  const far = Math.abs((thighs[59] ?? 0) - (thighs[29] ?? 0));
  expect(far).toBeGreaterThan(0.5);
  const jerks = thighs.slice(1).map((thigh, i) => Math.abs(thigh - (thighs[i] ?? 0)));
  expect(Math.max(...jerks)).toBeLessThan(far / 3);
});
