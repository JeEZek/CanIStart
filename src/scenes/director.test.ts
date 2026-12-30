import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { STILL, type Walker } from '../core/walk.ts';
import { him } from '../shared/seeThrough.ts';
import { shot } from '../world/camera.ts';
import type { Shots } from '../world/set/index.ts';
import { createDirector } from './director.ts';
import { type Chapter, isAboutHim } from './story.ts';

const SHOTS: Shots = {
  far: () => shot([0, 60, 90], [0, 0, 0]),
  veryFar: shot([0, 120, 210], [0, 0, 0]),
};
const canvas = new EventTarget() as HTMLElement;
const CHAPTERS: Chapter[] = [
  'builds',
  'shows',
  'runs',
  'asks again',
  'throws back',
  'runs',
  'enjoys',
  'returns',
  'boasts',
  'makes more',
  'begs',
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
  expect(cuts).toEqual([
    'builds',
    'runs',
    'asks again',
    'throws back',
    'returns',
    'boasts',
    'is over',
  ]);
});

test('the end begins close to both of them, and then the camera rises more and more quickly', () => {
  const director = createDirector(new PerspectiveCamera(), false, SHOTS, canvas);
  const highAfter = (chapter: Chapter, steps: number) => {
    for (let i = 0; i < steps; i++) director.step({ chapter, steps: i }, STILL);
    return director.eye.y;
  };
  const near = highAfter('returns', 1);
  expect(near).toBeLessThan(4);
  expect(highAfter('returns', 60)).toBeCloseTo(near);
  expect(highAfter('boasts', 30)).toBeLessThan(near + 5);
  expect(highAfter('boasts', 400)).toBeGreaterThan(110);
});

/** How clear everything before him is after so many steps of this chapter. */
function clearAfter(chapter: Chapter, count: number, at = new Vector3()): number {
  const camera = new PerspectiveCamera(35, 1.6);
  const director = createDirector(camera, true, SHOTS, canvas);
  const walker = { ...STILL, x: at.x, y: at.y, z: at.z };
  for (let steps = 0; steps < count; steps++) director.step({ chapter, steps }, walker);
  director.draw(1, at);
  return him.share.value;
}

test('one sees through what hides him, softly and only while the picture is about him', () => {
  for (const chapter of CHAPTERS)
    expect(clearAfter(chapter, 60), chapter).toBe(isAboutHim({ chapter, steps: 0 }) ? 1 : 0);
  expect(CHAPTERS.filter((chapter) => clearAfter(chapter, 60) === 0)).toEqual(
    expect.arrayContaining(['builds', 'shows', 'returns', 'boasts', 'makes more', 'begs']),
  );
  expect(clearAfter('runs', 10)).toBeCloseTo(0.5);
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
