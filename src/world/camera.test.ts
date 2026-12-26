import { expect, test } from 'vitest';
import { STILL, type Walker } from '../core/walk.ts';
import { between, follow, shot } from './camera.ts';

const behind = shot([0, 4, 9], [0, 1, -2]);
const still: Walker = { ...STILL, x: 5, z: 7 };
const empty = () => shot([0, 0, 0], [0, 0, 0]);
const place = (person: Walker, lead = 1) => follow(behind, person, lead, empty());

test('the camera stands behind the person', () => {
  expect(place(still).eye.toArray()).toEqual([5, 4, 16]);
});

test('it goes ahead of him, further when he comes towards it', () => {
  const away = place({ ...still, speedZ: -5 }).target.z - place(still).target.z;
  const towards = place({ ...still, speedZ: 5 }).target.z - place(still).target.z;
  expect(away).toBeLessThan(0);
  expect(towards).toBeGreaterThan(-away);
});

test('without a lead it does not care how fast he is', () => {
  const running = { ...still, speedX: 5, speedZ: 5 };
  expect(place(running, 0).eye.toArray()).toEqual(place(still).eye.toArray());
});

test('it never turns', () => {
  const look = ({ eye, target }: ReturnType<typeof place>) => target.clone().sub(eye).toArray();
  expect(look(place({ ...still, turn: 2, speedX: -5, speedZ: 5 }))).toEqual(look(place(still)));
});

test('a shot between two others starts and ends at them', () => {
  const far = shot([0, 60, 90], [0, 0, 0]);
  expect(between(behind, far, 0, empty()).eye.toArray()).toEqual([0, 4, 9]);
  expect(between(behind, far, 1, empty()).eye.toArray()).toEqual([0, 60, 90]);
});
