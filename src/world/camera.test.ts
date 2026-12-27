import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { STILL, type Walker } from '../core/walk.ts';
import { AWAY, between, follow, lookDownOn, shot } from './camera.ts';

const near = shot([0, 4, 9], [0, 1, -2]);
const empty = () => shot([0, 0, 0], [0, 0, 0]);

test('a shot goes along with the person and never turns', () => {
  const look = ({ eye, target }: ReturnType<typeof follow>) => target.clone().sub(eye).toArray();
  const person: Walker = { ...STILL, x: 5, z: 7, turn: 2, speedX: -5, speedZ: 5 };
  expect(follow(near, person, empty()).eye.toArray()).toEqual([5, 4, 16]);
  expect(look(follow(near, person, empty()))).toEqual(look(near));
});

test('a shot between two others starts and ends at them', () => {
  const far = shot([0, 60, 90], [0, 0, 0]);
  expect(between(near, far, 0, empty()).eye.toArray()).toEqual([0, 4, 9]);
  expect(between(near, far, 1, empty()).eye.toArray()).toEqual([0, 60, 90]);
});

/** What the camera shows of a place: the edges of the picture are at -1 and 1. */
function see(away: number, x: number, z: number, y = 0): Vector3 {
  const camera = new PerspectiveCamera(35, 16 / 9);
  const { eye, target } = lookDownOn(0, 0, 0, away, empty());
  camera.position.copy(eye);
  camera.lookAt(target);
  camera.updateMatrixWorld();
  return new Vector3(x, y, z).project(camera);
}

test('the visitor stands in the middle, and one sees the road behind him as well as the one ahead', () => {
  const him = see(AWAY.usual, 0, 0, 0.5);
  expect(him.x).toBeCloseTo(0);
  expect(him.y).toBeCloseTo(0);
  expect(see(AWAY.usual, 0, 7).y).toBeGreaterThan(-1);
  expect(see(AWAY.usual, 0, -25).y).toBeLessThan(1);
  for (const side of [-1, 1]) expect(Math.abs(see(AWAY.usual, side * 9, 0).x)).toBeLessThan(1);
});

test('from farther away one sees more of the road behind him', () => {
  const behind = [AWAY.near, AWAY.usual, AWAY.far].map((away) => see(away, 0, 4).y);
  expect(behind).toEqual(behind.toSorted((one, other) => one - other));
});
