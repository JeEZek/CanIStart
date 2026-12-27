import { expect, test } from 'vitest';
import { STILL, type Walker } from '../core/walk.ts';
import { between, follow, shot } from './camera.ts';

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
