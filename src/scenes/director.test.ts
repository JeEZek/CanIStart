import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { STILL, type Walker } from '../core/walk.ts';
import { him } from '../shared/seeThrough.ts';
import { shot } from '../world/camera.ts';
import { groundAt, HALF, HILL, heightAt, isInside, SQUARE, START } from '../world/map.ts';
import type { Shots } from '../world/set/index.ts';
import { liftOverHill } from './along.ts';
import { createDirector } from './director.ts';
import { type Chapter, isAboutHim } from './story.ts';

const SHOTS: Shots = {
  behind: shot([0, 4.6, 9], [0, 1, -2]),
  above: shot([0, 7.4, 11.5], [0, 0.6, 1.5]),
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

/** What the camera shows of the lighthouse to somebody who stands here: the place so high above its foot, -1 to 1. */
function lighthouseFrom({ x, z }: { x: number; z: number }, high: number): Vector3 {
  const camera = new PerspectiveCamera(35, 16 / 9);
  const behind = shot([0, 4.6, 9], [0, 1.6, -2]);
  const director = createDirector(camera, true, { ...SHOTS, behind });
  const visitor = { ...STILL, x, y: heightAt(x, z), z };
  for (let steps = 0; steps < 200; steps++) director.step({ chapter: 'runs', steps }, visitor);
  director.draw(1, new Vector3(x, visitor.y, z));
  camera.updateProjectionMatrix();
  return new Vector3(HILL.x, heightAt(HILL.x, HILL.z) + high, HILL.z).project(camera);
}

test('whoever comes to the square looks up a little and sees the lighthouse', () => {
  const { x, z, radius } = SQUARE;
  for (const at of [SQUARE, { x, z: z + radius }, { x: x - 6, z: z + 4 }, { x: x + 6, z: z + 4 }]) {
    const { x: right, y: up } = lighthouseFrom(at, 5.5);
    expect(right).toBeGreaterThan(0);
    expect(right).toBeLessThan(0.95);
    expect(up).toBeLessThan(1);
  }
  // Everywhere else the camera looks at the visitor and at the road before him.
  expect(lighthouseFrom(START, 5.5).y).toBeGreaterThan(1);
});

test('no hill stands between the camera and the visitor, wherever he is', () => {
  for (let x = -HALF + 1; x < HALF; x += 3)
    for (let z = -HALF + 1; z < HALF; z += 3) {
      const visitor = { ...STILL, x, z, y: heightAt(x, z) };
      const eye = new Vector3(x, visitor.y * 0.6 + 4.6, z + 9);
      eye.y += liftOverHill(eye, visitor);
      for (let part = 0.1; part <= 1; part += 0.1) {
        const at = new Vector3(x, visitor.y, z).lerp(eye, part);
        if (!isInside(at.x, at.z)) continue;
        expect(at.y, `${x}, ${z}`).toBeGreaterThan(groundAt(at.x, at.z));
      }
    }
});

/** How clear everything before him is after so many steps of this chapter. */
function clearAfter(chapter: Chapter, count: number, at = new Vector3()): number {
  const camera = new PerspectiveCamera(35, 1.6);
  const director = createDirector(camera, true, SHOTS);
  const walker = { ...STILL, x: at.x, y: at.y, z: at.z };
  for (let steps = 0; steps < count; steps++) director.step({ chapter, steps }, walker);
  director.draw(1, at);
  return him.share.value;
}

test('one sees through what hides him, softly and only while the picture is about him', () => {
  for (const chapter of CHAPTERS)
    expect(clearAfter(chapter, 60), chapter).toBe(isAboutHim({ chapter, steps: 0 }) ? 1 : 0);
  expect(CHAPTERS.filter((chapter) => clearAfter(chapter, 60) === 0)).toEqual(
    expect.arrayContaining(['turns', 'builds', 'shows', 'returns', 'boasts', 'makes more', 'begs']),
  );
  expect(clearAfter('runs', 10)).toBeCloseTo(0.5);
});

test('the clear circle follows him', () => {
  const camera = new PerspectiveCamera(35, 1.6);
  const director = createDirector(camera, false, SHOTS);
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
