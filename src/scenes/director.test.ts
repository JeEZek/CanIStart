import { PerspectiveCamera } from 'three/webgpu';
import { expect, test } from 'vitest';
import { STILL, type Walker } from '../core/walk.ts';
import { shot } from '../world/camera.ts';
import type { Shots } from '../world/set/index.ts';
import { createDirector } from './director.ts';
import type { Chapter } from './story.ts';

const SHOTS: Shots = {
  behind: shot([0, 4.6, 9], [0, 1, -2]),
  far: () => shot([0, 60, 90], [0, 0, 0]),
  veryFar: shot([0, 120, 210], [0, 0, 0]),
};
const CHAPTERS: Chapter[] = [
  'turns',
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

/** The way of the camera in every single step of a story with one second for each chapter. */
function waysOf(isCalm: boolean, walker: Walker): number[] {
  const director = createDirector(new PerspectiveCamera(), isCalm, SHOTS);
  return CHAPTERS.flatMap((chapter) =>
    Array.from({ length: 60 }, (_, steps) => {
      const before = director.eye.clone();
      director.step({ chapter, steps }, walker);
      return before.distanceTo(director.eye);
    }),
  );
}

test('the camera flies from one chapter to the next', () => {
  const ways = waysOf(false, STILL);
  expect(ways.filter((way) => way > 0.01).length).toBeGreaterThan(200);
});

test('a calm camera only cuts, once for every new place', () => {
  const ways = waysOf(true, { ...STILL, speedX: 5 });
  expect(ways.filter((way) => way > 1e-9)).toHaveLength(8);
});

test('the end begins close to both of them, and then the camera rises more and more quickly', () => {
  const director = createDirector(new PerspectiveCamera(), false, SHOTS);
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

test('the camera does not hurry ahead of somebody who runs against a wall', () => {
  const eyeOf = (getsOn: boolean) => {
    const director = createDirector(new PerspectiveCamera(), false, SHOTS);
    for (let steps = 0; steps < 200; steps++) {
      const z = getsOn ? steps * -(5 / 60) : 0;
      director.step({ chapter: 'runs', steps }, { ...STILL, z, speedZ: -5 });
    }
    return director.eye;
  };
  expect(eyeOf(false).z).toBeCloseTo(9);
  expect(eyeOf(true).z).toBeLessThan(-5 * (200 / 60) + 9);
});

test('the camera stays away from the painted walls, and the visitor stays in the picture', () => {
  const at = (x: number) => {
    const director = createDirector(new PerspectiveCamera(35, 1.6), true, SHOTS);
    for (let steps = 0; steps < 200; steps++)
      director.step({ chapter: 'runs', steps }, { ...STILL, x });
    return director;
  };
  expect(at(20).eye.x).toBeCloseTo(20);
  expect(at(20).aside).toBe(0);
  for (const side of [-1, 1]) {
    const { eye, aside } = at(side * 47);
    expect(Math.abs(eye.x)).toBeLessThan(45);
    expect(aside * side).toBeGreaterThan(0.3);
    expect(aside * side).toBeLessThan(0.7);
  }
  expect(at(60).eye.x).toBeCloseTo(60);
});
