import { PerspectiveCamera } from 'three/webgpu';
import { expect, test } from 'vitest';
import { AWAY, lensBehind, shot, standBehind } from '../camera.ts';
import { HALF } from '../map.ts';
import { seesPast } from './past.ts';

/** The camera behind somebody who stands here. */
function behind(x: number, z: number, aspect: number): PerspectiveCamera {
  const camera = new PerspectiveCamera(lensBehind(aspect), aspect);
  const { eye } = standBehind(x, 0, z, AWAY.usual, aspect, shot([0, 0, 0], [0, 0, 0]));
  camera.position.copy(eye);
  return camera;
}

test.each([
  ['a computer', 1.6],
  ['a very wide screen', 3.5],
  ['a phone', 0.46],
])(
  'on %s one sees past the end of a side wall from its corner, and from nowhere else',
  (_, aspect) => {
    for (const side of [-1, 1]) {
      expect(seesPast(behind(side * (HALF - 2), HALF - 2, aspect))).toBe(true);
      // In the middle of the front the land is wider than every picture, and farther inside the wall hides everything.
      expect(seesPast(behind(side * 5, HALF - 2, aspect))).toBe(false);
      expect(seesPast(behind(side * (HALF - 2), 0, aspect))).toBe(false);
    }
  },
);

test('a phone sees less to its sides, so it sees past the end later', () => {
  const [computer, phone] = [1.6, 0.46].map((aspect) => {
    let x = 0;
    while (!seesPast(behind(x, HALF - 2, aspect))) x += 0.1;
    return x;
  });
  expect(phone).toBeGreaterThan(computer ?? HALF);
});
