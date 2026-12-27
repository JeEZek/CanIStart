import { PerspectiveCamera } from 'three/webgpu';
import { expect, test } from 'vitest';
import { viewAngle } from '../../core/angle.ts';
import { AWAY, shot, standBehind } from '../camera.ts';
import { groundAt, HILL } from '../map.ts';
import { lookFrom, sideAt } from './sight.ts';

/** The camera behind a visitor who stands here. */
function behind(x: number, z: number, aspect: number): PerspectiveCamera {
  const camera = new PerspectiveCamera(viewAngle(aspect), aspect);
  const { eye, target } = standBehind(x, groundAt(x, z), z, AWAY.usual, shot([0, 0, 0], [0, 0, 0]));
  camera.position.copy(eye);
  camera.lookAt(target);
  camera.updateMatrixWorld();
  return camera;
}

test('the ground begins where the lower edge of the picture meets it, on every screen and on the hill', () => {
  for (const aspect of [0.46, 0.75, 16 / 9, 2560 / 1080])
    for (const [x, z] of [
      [0, 39],
      [2, -30],
      [HILL.x - 2, HILL.z + 10],
      [HILL.x, HILL.z + 3],
    ] as const) {
      const camera = behind(x, z, aspect);
      const eye = lookFrom(camera, 26);
      for (const side of [-0.99, 0, 0.99])
        for (let ahead = 0; ahead < eye.begins; ahead += 0.2) {
          const place = camera.position.clone();
          place.x += side * sideAt(eye, ahead);
          place.z -= ahead;
          place.y = groundAt(place.x, place.z);
          expect(place.project(camera).y, `${aspect}: ${x}, ${z}`).toBeLessThan(-1);
        }
    }
});

test('a phone that is held upright sees the ground much closer', () => {
  const computer = lookFrom(behind(0, 39, 16 / 9), 26).begins;
  const phone = lookFrom(behind(0, 39, 0.46), 26).begins;
  expect(computer).toBeGreaterThan(4);
  expect(phone).toBeLessThan(computer - 2);
});

test('the picture reaches as far to its sides as the camera says', () => {
  const camera = behind(0, 39, 16 / 9);
  const eye = lookFrom(camera, 26);
  const place = camera.position.clone();
  place.x += sideAt(eye, 12);
  place.z -= 12;
  place.y = 0;
  expect(place.project(camera).x).toBeCloseTo(1);
});
