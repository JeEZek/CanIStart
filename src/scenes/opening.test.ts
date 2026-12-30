import { expect, test } from 'vitest';
import { STEP_SECONDS } from '../core/steps.ts';
import { RUNS_AT, SPANS } from '../world/building/clock.ts';
import { type Shot, shot } from '../world/camera.ts';
import { FIRST, filmAt, pictureAt } from './opening.ts';

const HOME = shot([0, 6.1, 52.6], [0, 2.2, 37.8]);
const film = Array.from({ length: Math.ceil(RUNS_AT / STEP_SECONDS) + 1 }, (_, i) => {
  const seconds = Math.min(RUNS_AT, i * STEP_SECONDS);
  const { eye, target } = filmAt(seconds, HOME, shot([0, 0, 0], [0, 0, 0]));
  return { seconds, eye, target };
});
const away = (one: Shot, other: Shot) =>
  one.eye.distanceTo(other.eye) + one.target.distanceTo(other.target);

test('the film begins before the robot and ends behind the visitor', () => {
  const [first, last] = [film[0], film.at(-1)];
  expect(first && away(first, FIRST)).toBeCloseTo(0);
  expect(last && away(last, HOME)).toBeCloseTo(0);
});

test('the camera never jumps, and near the ground it is slow', () => {
  film.slice(1).forEach((now, i) => {
    const before = film[i];
    if (!before) return;
    const way = now.eye.distanceTo(before.eye);
    expect(way, `${now.seconds}`).toBeLessThan(0.05 * now.eye.distanceTo(now.target) + 0.05);
  });
});

test('while the arrow works on the land one sees all of it from above', () => {
  for (const { seconds, eye } of film)
    if (seconds > SPANS.ground[0] + 0.2 && seconds < SPANS.colour[1])
      expect(eye.y, `${seconds}`).toBeGreaterThan(75);
});

test('whoever wants less motion sees three pictures and no flight', () => {
  const pictures = film.map(({ seconds }) => pictureAt(seconds, HOME));
  expect(new Set(pictures).size).toBe(3);
  expect(pictures[0]).toBe(FIRST);
  expect(pictures.at(-1)).toBe(HOME);
});
