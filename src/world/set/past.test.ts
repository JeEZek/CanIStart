import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { AWAY, lensBehind, shot, standBehind } from '../camera.ts';
import { FLOOR, HALF, WALL_TOP } from '../map.ts';
import { seesPast } from './past.ts';

/** The camera behind somebody who stands here. */
function behind(x: number, z: number, aspect: number): PerspectiveCamera {
  const camera = new PerspectiveCamera(lensBehind(aspect), aspect);
  const { eye, target } = standBehind(x, 0, z, AWAY.usual, aspect, shot([0, 0, 0], [0, 0, 0]));
  camera.position.copy(eye);
  camera.lookAt(target);
  camera.updateMatrixWorld();
  return camera;
}

/** Is any place of the front end of the right wall in the picture, from its foot to its top? */
function showsEnd(camera: PerspectiveCamera): boolean {
  const places = 2000;
  return Array.from({ length: places + 1 }, (_, i) => {
    const y = FLOOR + ((WALL_TOP - FLOOR) * i) / places;
    return new Vector3(HALF, y, HALF).project(camera);
  }).some(({ x, y, z }) => Math.abs(x) < 1 && Math.abs(y) < 1 && z < 1);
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

test.each([1.6, 2.4, 1, 0.46])(
  'the wood is there exactly when the end of the wall is in a picture of this shape: %s',
  (aspect) => {
    const wrong: string[] = [];
    for (let x = HALF - 12; x < HALF; x += 0.5)
      for (let z = HALF - 14; z < HALF; z += 0.5) {
        const camera = behind(x, z, aspect);
        if (seesPast(camera) !== showsEnd(camera)) wrong.push(`${x}, ${z}`);
      }
    expect(wrong).toEqual([]);
  },
);
