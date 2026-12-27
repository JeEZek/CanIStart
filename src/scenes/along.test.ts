import { PerspectiveCamera } from 'three/webgpu';
import { expect, test } from 'vitest';
import { STEP_SECONDS } from '../core/steps.ts';
import { RUN_SPEED, STILL, type Walker } from '../core/walk.ts';
import { shot } from '../world/camera.ts';
import { createAlong } from './along.ts';

const behind = shot([0, 4.6, 9], [0, 1.6, -2]);
const above = shot([0, 7.4, 11.5], [0, 0.6, 1.5]);
/** Far out on the white floor, where no hill and no wall lifts the camera. */
const START: Walker = { ...STILL, z: 90 };

/** He runs with these parts of his full speed, for so many seconds each. How high does the camera stand then? */
function highAfter(
  runs: readonly (readonly [x: number, z: number, seconds: number])[],
  calm = false,
) {
  const along = createAlong(new PerspectiveCamera(35, 1.6), calm, { behind, above });
  let walker = START;
  along.look(walker);
  for (const [x, z, seconds] of runs)
    for (let steps = 0; steps < seconds / STEP_SECONDS; steps++) {
      const [speedX, speedZ] = [x * RUN_SPEED, z * RUN_SPEED];
      const at = { x: walker.x + speedX * STEP_SECONDS, z: walker.z + speedZ * STEP_SECONDS };
      walker = { ...walker, ...at, speedX, speedZ };
      along.look(walker);
    }
  return along.shot().eye.y;
}

test('the camera rises for somebody who runs towards it, but not for a single step', () => {
  expect(highAfter([[0, -1, 2]])).toBeCloseTo(behind.eye.y);
  expect(highAfter([[0, 1, 0.1]])).toBeCloseTo(behind.eye.y);
  expect(highAfter([[0, 1, 2]])).toBeCloseTo(above.eye.y);
  expect(highAfter([[0.7, 0.7, 2]])).toBeCloseTo(above.eye.y);
});

test('it stays up while he runs aside, and sinks when he turns around or stands', () => {
  expect(
    highAfter([
      [0, 1, 2],
      [1, 0, 2],
    ]),
  ).toBeCloseTo(above.eye.y);
  expect(
    highAfter([
      [0, 1, 2],
      [0, -1, 2],
    ]),
  ).toBeCloseTo(behind.eye.y);
  expect(
    highAfter([
      [0, 1, 2],
      [0, 0, 2],
    ]),
  ).toBeCloseTo(behind.eye.y);
});

test('a calm camera never rises', () => {
  expect(highAfter([[0, 1, 2]], true)).toBeCloseTo(behind.eye.y);
});
