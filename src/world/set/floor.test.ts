import { PerspectiveCamera } from 'three/webgpu';
import { expect, test } from 'vitest';
import { clock, RUNS_AT } from '../building/clock.ts';
import { groundAt, HALF, PLAIN } from '../map.ts';
import { createFloor } from './floor.ts';

type Place = readonly [x: number, y: number, z: number];

/** So many parts of the floor are drawn for a camera that looks to the back and a little down. */
function drawnFrom([x, y, z]: Place, now = RUNS_AT): number {
  clock.value = now;
  const camera = new PerspectiveCamera(35, 16 / 9, 0.1, 2000);
  camera.position.set(x, y, z);
  camera.lookAt(x, y * 0.36, z - 14.8);
  camera.updateMatrixWorld();
  const { view, show } = createFloor();
  show(camera);
  return view.children.filter(({ visible }) => visible).length;
}

test('the white floor and the cut are only drawn for somebody who can see them', () => {
  const hidden: Place[] = [
    [0, 6.1, 20],
    [0, 6.1, 52.6],
  ];
  for (const place of hidden) expect(drawnFrom(place), `${place}`).toBe(0);
  const seen: Place[] = [
    [0, 6.1, 70],
    [0, 87, 116],
    // Past the end of a side wall one looks out too.
    [-45, 6.1, 54.6],
    [45, 6.1, 54.6],
  ];
  for (const place of seen) expect(drawnFrom(place), `${place}`).toBe(2);
});

test('before the land comes the robot stands on the white floor', () => {
  expect(drawnFrom([0, 1.8, 9.4], 0)).toBe(1);
});

test('the front edge of the land runs straight across', () => {
  for (let x = -HALF; x <= HALF; x += 4) expect(groundAt(x, HALF)).toBeCloseTo(PLAIN);
});
