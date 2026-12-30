import { expect, test } from 'vitest';
import { NO_WISH } from '../core/input.ts';
import type { Land } from '../core/walk.ts';
import { LAST_PLACE, START } from '../world/map.ts';
import { flyHome } from './astray.ts';
import { createGrabbing } from './grabbing.ts';
import { createMoving } from './moving.ts';
import { partOf, type Story } from './story.ts';

const FLAT: Land = { heightAt: () => 0, obstacles: [] };
/** Ahead of him the land is as high as a roof, and it goes down again behind its edge. */
const ROOF: Land = {
  heightAt: (_, z) => (z < START.z - 1 ? 1.5 : 0),
  slopeAt: (_, z) => (z < START.z - 1 ? { x: 0, z: 1 } : null),
  obstacles: [],
};
const AHEAD = { ...NO_WISH, ahead: 1 };
const RUNS: Story = { chapter: 'runs', steps: 1 };

const play = (land = FLAT, isCalm = false) => createMoving(createGrabbing([]), land, isCalm);

test('he runs himself as long as the story does not need him', () => {
  const him = play();
  for (let i = 0; i < 30; i++) him.step(RUNS, AHEAD);
  expect(him.now.z).toBeLessThan(START.z - 1);
  expect(him.before.z).toBeGreaterThan(him.now.z);
  expect(him.act).toBeNull();
});

test('his body knows when he climbs up himself and when he slides down', () => {
  const him = play(ROOF);
  const deeds = Array.from({ length: 240 }, (_, step) => {
    him.step(RUNS, step < 120 ? { ...AHEAD, jump: step === 30 } : NO_WISH);
    return him.act?.deed;
  });
  const changes = deeds.filter((deed, i) => deed !== deeds[i - 1]);
  expect(changes).toEqual(['climbs', undefined, 'slides', undefined]);
  expect(him.now).toMatchObject({ y: 0, rise: 0 });
});

test('the story puts him somewhere else, and nobody sees him on the way', () => {
  const him = play();
  him.step(RUNS, AHEAD);
  him.step({ chapter: 'returns', steps: 0 }, NO_WISH);
  expect(him.now).toMatchObject({ x: LAST_PLACE.x, z: LAST_PLACE.z });
  expect(him.before).toBe(him.now);
});

test('the robot throws him back from where he has run to, and whoever wants less motion is back at once', () => {
  const flight: Story = { chapter: 'throws back', steps: 50 };
  for (const isCalm of [false, true]) {
    const him = play(FLAT, isCalm);
    for (let i = 0; i < 600 && !him.isAstray; i++) him.step(RUNS, { ...NO_WISH, ahead: -1 });
    expect(him.isAstray).toBe(true);
    const from = him.now;
    him.step({ ...flight, steps: 49 }, NO_WISH);
    him.step(flight, NO_WISH);
    expect(him.now).toEqual(flyHome(from, isCalm ? 1 : partOf(flight), FLAT));
  }
});
