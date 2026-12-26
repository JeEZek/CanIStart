import { PerspectiveCamera } from 'three/webgpu';
import { expect, test } from 'vitest';
import { STILL } from '../core/walk.ts';
import { createDirector } from './director.ts';

test('the camera does not hurry ahead of somebody who runs against a wall', () => {
  const eyeOf = (getsOn: boolean) => {
    const director = createDirector(new PerspectiveCamera(), false, STILL);
    for (let steps = 0; steps < 200; steps++) {
      const z = getsOn ? steps * -(5 / 60) : 0;
      director.step({ ...STILL, z, speedZ: -5 });
    }
    return director.eye;
  };
  expect(eyeOf(false).z).toBeCloseTo(9);
  expect(eyeOf(true).z).toBeLessThan(-5 * (200 / 60) + 9);
});

test('the camera stays away from the painted walls, and the visitor stays in the picture', () => {
  const at = (x: number) => {
    const director = createDirector(new PerspectiveCamera(35, 1.6), true, STILL);
    for (let steps = 0; steps < 200; steps++) director.step({ ...STILL, x });
    return director;
  };
  expect(at(20).eye.x).toBeCloseTo(20);
  expect(at(20).aside).toBe(0);
  for (const side of [-1, 1]) {
    const { eye, aside } = at(side * 47);
    expect(Math.abs(eye.x)).toBeLessThan(45);
    expect(aside * side).toBeGreaterThan(0.3);
    expect(aside * side).toBeLessThan(0.7);
  }
  expect(at(60).eye.x).toBeCloseTo(60);
});
