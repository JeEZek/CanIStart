import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { viewAngle } from '../core/angle.ts';
import { STILL, type Walker } from '../core/walk.ts';
import { him } from '../shared/seeThrough.ts';
import { lensBehind, shot } from '../world/camera.ts';
import type { Shots } from '../world/set/index.ts';
import { createDirector } from './director.ts';
import type { Chapter } from './story.ts';

const SHOTS: Shots = { far: () => shot([0, 60, 90], [0, 0, 0]) };
const canvas = new EventTarget() as HTMLElement;
const CHAPTERS: Chapter[] = [
  'builds',
  'shows',
  'runs',
  'asks again',
  'throws back',
  'runs',
  'enjoys',
  'copies',
  'returns',
  'boasts',
  'makes more',
  'begs',
  'calls',
  'is over',
];

/** Every single step of a story with one second for each chapter, and how far the camera goes in it. */
function waysOf(isCalm: boolean, walker: Walker) {
  const director = createDirector(new PerspectiveCamera(), isCalm, SHOTS, canvas);
  return CHAPTERS.flatMap((chapter) =>
    Array.from({ length: 60 }, (_, steps) => {
      const before = director.eye.clone();
      director.step({ chapter, steps }, walker);
      return { chapter, way: before.distanceTo(director.eye) };
    }),
  );
}

test('the camera flies from one chapter to the next', () => {
  const ways = waysOf(false, STILL);
  expect(ways.filter(({ way }) => way > 0.01).length).toBeGreaterThan(200);
});

test('a calm camera only cuts, once for every new place', () => {
  const ways = waysOf(true, { ...STILL, speedX: 5 });
  const cuts = ways.filter(({ way }) => way > 1e-9).map(({ chapter }) => chapter);
  // It shows all worlds from above, and while the robot makes more of them it is with him again.
  expect(cuts).toEqual(['shows', 'runs', 'asks again', 'throws back', 'copies', 'makes more']);
});

type Played = readonly [chapter: Chapter, seconds: number];

/** The camera with its lens after some seconds of these chapters, one after the other. */
function playOn(aspect: number, isCalm: boolean, chapters: readonly Played[]) {
  const camera = new PerspectiveCamera(viewAngle(aspect), aspect);
  const director = createDirector(camera, isCalm, SHOTS, canvas);
  for (const [chapter, seconds] of chapters)
    for (let steps = 0; steps < seconds * 60; steps++) director.step({ chapter, steps }, STILL);
  director.draw(1, new Vector3());
  return { camera, director };
}
const play = (isCalm: boolean, ...chapters: readonly Played[]) => playOn(1.6, isCalm, chapters);
const RAN: Played = ['runs', 3];
const COPIED: Played = ['copies', 6.6];

test('in the end the camera rises softly from where it stands, with a wider and wider lens', () => {
  const ground = play(false, RAN).camera;
  let before = ground;
  for (const [seconds, high] of [
    [0.1, 7],
    [1.05, 70],
    [2.5, 123],
    [6.6, 176],
  ] as const) {
    const { camera, director } = play(false, RAN, ['copies', seconds]);
    expect(camera.position.y).toBeGreaterThan(before.position.y);
    expect(camera.position.y).toBeLessThan(high);
    expect(camera.fov).toBeGreaterThanOrEqual(before.fov);
    expect(director.isAbove).toBe(true);
    before = camera;
  }
  expect(before.position.y).toBeCloseTo(175);
  expect(before.fov).toBeCloseTo(50);
});

test('it stays above as long as somebody asks or reads, and then it comes down to him', () => {
  const { position, fov } = play(false, RAN).camera;
  const above = [RAN, COPIED, ['returns', 0.7], ['boasts', 30]] as const;
  for (const last of [
    ['boasts', 1],
    ['calls', 20],
    ['makes more', 0.9],
  ] as const)
    expect(play(false, ...above, last).camera.position.y, last[0]).toBeCloseTo(175);
  for (const ways of [
    [
      ['makes more', 3.2],
      ['begs', 1],
    ],
    [
      ['calls', 3],
      ['is over', 3],
    ],
  ] as const) {
    const { camera, director } = play(false, ...above, ...ways);
    expect(camera.position.distanceTo(position)).toBeLessThan(0.01);
    expect(camera.fov).toBeCloseTo(fov);
    expect(director.isAbove).toBe(false);
  }
});

test('whoever wants less motion sees all worlds at once, and at once himself again', () => {
  expect(play(true, RAN, ['copies', 0.01]).camera.position.y).toBeCloseTo(175);
  expect(play(true, RAN, ['copies', 0.01]).camera.fov).toBeCloseTo(50);
  const back = play(true, RAN, COPIED, ['makes more', 1.1]).camera;
  expect(back.position.y).toBeLessThan(10);
  expect(back.fov).toBeCloseTo(35);
});

test('an upright phone has a calmer lens as long as the camera is with him', () => {
  const PHONE = 0.46;
  const lens = (isCalm: boolean, ...chapters: readonly Played[]) =>
    playOn(PHONE, isCalm, chapters).camera.fov;
  expect(lensBehind(PHONE)).toBeLessThan(viewAngle(PHONE) - 20);
  for (const isCalm of [false, true]) {
    expect(lens(isCalm, ['asks', 1])).toBeCloseTo(viewAngle(PHONE));
    // It has it already when the visitor may run.
    expect(lens(isCalm, ['builds', 10.2], ['shows', 3.4])).toBeCloseTo(lensBehind(PHONE));
    expect(lens(isCalm, RAN)).toBeCloseTo(lensBehind(PHONE));
    expect(lens(isCalm, RAN, ['asks again', 2])).toBeCloseTo(viewAngle(PHONE));
    expect(lens(isCalm, RAN, ['helps', 2])).toBeCloseTo(viewAngle(PHONE));
  }
  // It changes softly, but whoever wants less motion gets it at once.
  expect(lens(false, ['asks', 1], ['runs', 0.3])).toBeGreaterThan(lensBehind(PHONE) + 5);
  expect(lens(true, ['asks', 1], ['runs', 0.02])).toBeCloseTo(lensBehind(PHONE));
});

/** How clear everything before him is now. */
const clearNow = (...chapters: readonly Played[]) => {
  play(true, ...chapters);
  return him.share.value;
};

test('one sees through what hides him, softly and only while the picture is about him', () => {
  for (const chapter of ['runs', 'enjoys', 'asks again', 'throws back', 'is over'] as const)
    expect(clearNow([chapter, 1]), chapter).toBe(1);
  for (const chapter of ['asks', 'builds', 'shows', 'helps'] as const)
    expect(clearNow([chapter, 1]), chapter).toBe(0);
  expect(clearNow(['runs', 10 / 60])).toBeCloseTo(0.5);
  // In the end nobody looks at him, until the camera is with him again.
  expect(clearNow(RAN, COPIED, ['boasts', 1])).toBe(0);
  expect(clearNow(RAN, COPIED, ['makes more', 3.2], ['begs', 1])).toBe(1);
});

test('the clear circle follows him', () => {
  const camera = new PerspectiveCamera(35, 1.6);
  const director = createDirector(camera, false, SHOTS, canvas);
  for (let steps = 0; steps < 90; steps++) {
    const at = new Vector3(steps / 12, Math.sin(steps / 9) + 1, -steps / 20);
    director.step({ chapter: 'runs', steps }, { ...STILL, x: at.x, y: at.y, z: at.z });
    director.draw(1, at);
    const seen = camera.localToWorld(him.middle.value.clone());
    expect(seen.distanceTo(at)).toBeCloseTo(0.55);
    expect(seen.y).toBeGreaterThan(at.y);
    expect(him.feet.value).toBe(at.y);
  }
});
