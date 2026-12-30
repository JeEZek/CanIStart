import { Object3D } from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Act, Deed } from '../../core/act.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { STILL } from '../../core/walk.ts';
import { createActing } from './deeds/index.ts';
import { createFright } from './fright.ts';
import { stand } from './moves.ts';
import { createPose } from './pose.ts';

/** Shows each of these deeds for half a second, and says how frightened he is in the end. */
function show(...deeds: readonly (Deed | null)[]) {
  const acting = createActing();
  const pose = createPose();
  deeds.forEach((deed, i) => {
    const act: Act | null = deed && { deed, part: 1, walker: STILL };
    for (let step = 0; step < 30; step++) {
      const seconds = (i * 30 + step) * STEP_SECONDS;
      stand(pose, seconds);
      acting(pose, act, seconds, STEP_SECONDS);
    }
  });
  return pose.fright;
}

test('his fright belongs to the deed that has made it', () => {
  expect(show('cowers').stares).toBeGreaterThan(0.9);
  expect(show('cowers', 'climbs').stares).toBeLessThan(0.05);
  expect(show('cowers', 'tugs').stares).toBeLessThan(0.05);
  expect(show('cowers', null).stares).toBeLessThan(0.05);
});

test('afterwards his eyes are small again at once, but his hair sinks slowly', () => {
  const head = new Object3D();
  const frighten = createFright(head);
  const [hair, face] = head.children;
  const isSeen = () => [hair?.visible, face?.visible];
  frighten({ rises: 0, blown: 0, stares: 0 }, 0);
  expect(isSeen()).toEqual([false, false]);
  frighten({ rises: 1, blown: 0, stares: 1 }, 1);
  expect(isSeen()).toEqual([true, true]);
  frighten({ rises: 0, blown: 0, stares: 0 }, 2);
  expect(isSeen()).toEqual([true, false]);
  expect(hair?.scale.y).toBeLessThan(0.9);
  frighten({ rises: 0, blown: 0, stares: 0 }, 4);
  expect(isSeen()).toEqual([false, false]);
});
