import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { STILL, type Walker } from '../core/walk.ts';
import {
  AWAY,
  between,
  follow,
  lensBehind,
  seesBeside,
  seesHimAt,
  shot,
  standBehind,
} from './camera.ts';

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

const EVERY_DISTANCE = Object.values(AWAY);

/** What the camera shows of a place: the edges of the picture are at -1 and 1. */
function see(away: number, x: number, z: number, y = 0, aspect = 16 / 9): Vector3 {
  const camera = new PerspectiveCamera(35, aspect);
  const { eye, target } = standBehind(0, 0, 0, away, aspect, empty());
  camera.position.copy(eye);
  camera.lookAt(target);
  camera.updateMatrixWorld();
  return new Vector3(x, y, z).project(camera);
}

test('the visitor stands a little below the middle, and one sees the road behind him and everything ahead of him', () => {
  const him = see(AWAY.usual, 0, 0, 0.5);
  expect(him.x).toBeCloseTo(0);
  expect(him.y).toBeGreaterThan(-0.45);
  expect(him.y).toBeLessThan(-0.25);
  expect(see(AWAY.usual, 0, 4).y).toBeGreaterThan(-1);
  // The painted sky at the end of the land, as high as a house.
  expect(see(AWAY.usual, 0, -90, 5).y).toBeLessThan(1);
  for (const side of [-1, 1]) expect(Math.abs(see(AWAY.usual, side * 7, 0).x)).toBeLessThan(1);
});

test('from every distance he is at the same place of the picture', () => {
  const him = see(AWAY.usual, 0, 0, 0.5);
  for (const away of EVERY_DISTANCE) expect(see(away, 0, 0, 0.5).y).toBeCloseTo(him.y);
});

test('from farther away one sees more of the road behind him', () => {
  const behind = [AWAY.near, AWAY.usual, AWAY.far].map((away) => see(away, 0, 4).y);
  expect(behind).toEqual(behind.toSorted((one, other) => one - other));
});

test('on an upright phone it looks down at him from higher up, and he is as large on every one of them', () => {
  const steepOf = (aspect: number) => {
    const { eye } = standBehind(0, 0, 0, AWAY.usual, aspect, empty());
    return Math.atan2(eye.y - 0.5, eye.z);
  };
  expect(steepOf(0.46)).toBeGreaterThan(steepOf(16 / 9) + 0.1);
  for (const aspect of [0.45, 0.5, 0.56, 0.7]) {
    const camera = new PerspectiveCamera(lensBehind(aspect), aspect);
    expect(seesBeside(camera, AWAY.usual)).toBeCloseTo(4.15);
    // He stands a little below the middle, so there is room for the thumbs below him.
    expect(seesHimAt(camera)).toBeGreaterThan(-0.5);
    expect(seesHimAt(camera)).toBeLessThan(-0.35);
  }
});

test('it knows how far one sees beside him', () => {
  for (const aspect of [0.46, 16 / 9, 2560 / 1080])
    for (const away of EVERY_DISTANCE) {
      const beside = seesBeside(new PerspectiveCamera(35, aspect), away);
      expect(see(away, beside, 0, 0.5, aspect).x).toBeCloseTo(1);
    }
});
