import { PerspectiveCamera } from 'three/webgpu';
import { expect, test } from 'vitest';
import { viewAngle } from '../../core/angle.ts';
import { groundAt } from '../map.ts';
import { lookFrom, sideAt } from './sight.ts';

/** The camera behind a visitor who stands here. */
function behind(x: number, z: number, aspect: number): PerspectiveCamera {
  const camera = new PerspectiveCamera(viewAngle(aspect), aspect);
  const y = groundAt(x, z) * 0.6;
  camera.position.set(x, y + 4.6, z + 9);
  camera.lookAt(x, y + 1.6, z - 2);
  camera.updateMatrixWorld();
  return camera;
}

test('the picture reaches as far to its sides as the camera says', () => {
  const camera = behind(0, 39, 16 / 9);
  const eye = lookFrom(camera);
  const place = camera.position.clone();
  place.x += sideAt(eye, 12);
  place.z -= 12;
  place.y = 0;
  expect(place.project(camera).x).toBeCloseTo(1);
});
