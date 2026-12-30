import { expect, test, vi } from 'vitest';
import type { Act } from '../core/act.ts';
import { NO_WISH, type Wish } from '../core/input.ts';
import { type Land, STILL } from '../core/walk.ts';
import { LANDS_AT } from '../world/building/arrival.ts';
import { RUNS_AT } from '../world/building/clock.ts';
import { HALF, isInside, START } from '../world/map.ts';
import { flyHome } from './astray.ts';
import { createGrabbing } from './grabbing.ts';
import { createMoving } from './moving.ts';
import {
  beginning,
  goAstray,
  isFree,
  lookAround,
  partOf,
  type Story,
  sayYes,
  sinceYes,
  tell,
} from './story.ts';

const FLAT: Land = { heightAt: () => 0, obstacles: [] };
/** Ahead of him the land is as high as a roof, and it goes down again behind its edge. */
const ROOF: Land = {
  heightAt: (_, z) => (z < START.z - 1 ? 1.5 : 0),
  slopeAt: (_, z) => (z < START.z - 1 ? { x: 0, z: 1 } : null),
  obstacles: [],
};
const AHEAD = { ...NO_WISH, ahead: 1 };
const BACK = { ...NO_WISH, ahead: -1 };
const RUNS: Story = { chapter: 'runs', steps: 1 };

const NOTHING_DONE = { done: 0, all: 8 };
const ALL_DONE = { done: 8, all: 8 };

/** Plays from the yes until he stands on the road and may run. `see` looks at every step. */
function play({
  land = FLAT,
  isCalm = false,
  wish = NO_WISH,
  see = (_: number, __: ReturnType<typeof createMoving>) => {},
} = {}) {
  const things: { act: Act | null } = { act: null };
  const hands = { ...createGrabbing([]), letGo: vi.fn() };
  const him = createMoving(things, hands, land, isCalm);
  let story = sayYes(beginning);
  while (story.chapter !== 'runs' || him.isStunned) {
    him.step(story, story.chapter === 'runs' ? wish : NO_WISH);
    see(sinceYes(story) - RUNS_AT, him);
    story = tell(story, NOTHING_DONE);
  }
  return { things, hands, him };
}

test('the arrow brings him from above, he falls on the road and sits there for a moment', () => {
  const flight: { since: number; x: number; y: number; rise: number; sits: boolean }[] = [];
  const { him } = play({
    see: (since, { now: { x, y, rise }, grasp }) =>
      void flight.push({ since, x, y, rise, sits: grasp.fallen > 0 }),
  });
  const shows = flight.filter(({ since }) => since > -1.5);
  expect(shows[0]?.x).toBeGreaterThan(START.x + 3);
  expect(shows[0]?.y).toBeGreaterThan(4);
  const ways = shows.map(({ y }) => y);
  expect(ways).toEqual(ways.toSorted((one, other) => other - one));
  // The dust has to know when he touches the road.
  const lands = shows.find(({ rise }) => rise === 0);
  expect(lands?.since).toBeCloseTo(LANDS_AT, 1);
  expect(lands?.sits).toBe(true);
  expect(shows.filter(({ sits }) => sits).length).toBeGreaterThan(50);
  expect(him.now).toMatchObject({ y: 0, z: START.z });
  expect(him.now.x).toBeCloseTo(START.x);
  expect(him.grasp.fallen).toBe(0);
});

test('whoever wants to run gets up sooner, and nobody runs while he sits', () => {
  const steps = (wish: Wish) => {
    let count = 0;
    play({
      wish,
      see: (since, { now }) => {
        count += Number(since > 0);
        expect(now.z).toBe(START.z);
      },
    });
    return count;
  };
  expect(steps(AHEAD)).toBeLessThan(steps(NO_WISH) - 30);
  expect(steps(AHEAD)).toBeGreaterThan(24);
});

test('he runs himself as long as nothing takes him along', () => {
  const { him } = play();
  for (let i = 0; i < 30; i++) him.step(RUNS, AHEAD);
  expect(him.now.z).toBeLessThan(START.z - 1);
  expect(him.before.z).toBeGreaterThan(him.now.z);
  expect(him.act).toBeNull();
});

test('a thing takes him along and lets him go with the speed that he has', () => {
  const { things, hands, him } = play();
  him.step(RUNS, NO_WISH);
  expect(hands.letGo).not.toHaveBeenCalled();
  const act: Act = { deed: 'slides', walker: { ...STILL, x: 5, z: 5, speedX: 4 }, part: 0 };
  things.act = act;
  him.step(RUNS, AHEAD);
  expect(him.now).toBe(act.walker);
  expect(him.act).toBe(act);
  expect(hands.letGo).toHaveBeenCalled();
  things.act = null;
  him.step(RUNS, NO_WISH);
  expect(him.act).toBeNull();
  expect(him.now.x).toBeGreaterThan(5);
});

test('his body knows when he climbs up himself and when he slides down', () => {
  const { him } = play({ land: ROOF });
  const deeds = Array.from({ length: 240 }, (_, step) => {
    him.step(RUNS, step < 120 ? { ...AHEAD, jump: step === 30 } : NO_WISH);
    return him.act?.deed;
  });
  const changes = deeds.filter((deed, i) => deed !== deeds[i - 1]);
  expect(changes).toEqual(['climbs', undefined, 'slides', undefined]);
  expect(him.now).toMatchObject({ y: 0, rise: 0 });
});

const HANGS: Act = { deed: 'hangs', walker: { ...STILL, x: 5, z: 5, y: 2 }, part: 0 };

test('the robot throws him back to the road, away from a thing too', () => {
  const { things, him } = play();
  things.act = HANGS;
  him.step(RUNS, NO_WISH);
  him.step({ chapter: 'throws back', steps: 200 }, NO_WISH);
  expect(him.now).toMatchObject({ x: START.x, z: START.z });
  expect(him.act).toBeNull();
});

test('in the end a thing goes on with him, and afterwards he is where it has left him', () => {
  const { things, him } = play();
  things.act = HANGS;
  him.step({ chapter: 'copies', steps: 0 }, NO_WISH);
  expect(him.act).toBe(HANGS);
  things.act = null;
  for (const chapter of ['copies', 'returns', 'boasts', 'calls', 'is over'] as const)
    for (let steps = 0; steps < 60; steps++) him.step({ chapter, steps }, NO_WISH);
  expect(him.now).toMatchObject({ x: 5, y: 0, z: 5 });
});

test('whoever is outside when the last thing gets right is back on the road for the last question', () => {
  const { him } = play();
  for (let i = 0; i < 600 && him.now.z < HALF; i++) him.step(RUNS, BACK);
  const outside = new Set<string>();
  let story = RUNS;
  for (let i = 0; i < 20 * 60; i++) {
    // From above he answers that he wants to look around first.
    story = lookAround(tell(story, ALL_DONE));
    him.step(story, isFree(story) ? BACK : NO_WISH);
    if (him.isAstray) story = goAstray(story);
    if (!isInside(him.now.x, him.now.z)) outside.add(story.chapter);
  }
  expect(story.chapter).toBe('begs');
  expect(him.now).toMatchObject({ x: START.x, z: START.z });
  // As long as somebody sees him he does not disappear from there.
  expect([...outside]).toEqual(['enjoys', 'copies']);
});

test('whoever runs out while the robot makes more worlds still has a second for the last question', () => {
  const { him } = play();
  let story: Story = { chapter: 'makes more', steps: 0 };
  const chapters = Array.from({ length: 600 }, () => {
    story = tell(story, ALL_DONE);
    him.step(story, BACK);
    if (him.isAstray) story = goAstray(story);
    return story.chapter;
  });
  expect(chapters.filter((chapter) => chapter === 'begs').length).toBeGreaterThan(60);
  // After that he has run away as always.
  expect(chapters.at(-1)).toBe('asks again');
});

test('the robot throws him back from where he has run to, and whoever wants less motion is back at once', () => {
  const flight: Story = { chapter: 'throws back', steps: 50 };
  for (const isCalm of [false, true]) {
    const { him } = play({ isCalm });
    for (let i = 0; i < 600 && !him.isAstray; i++) him.step(RUNS, BACK);
    expect(him.isAstray).toBe(true);
    const from = him.now;
    him.step({ ...flight, steps: 49 }, NO_WISH);
    him.step(flight, NO_WISH);
    expect(him.now).toEqual(flyHome(from, isCalm ? 1 : partOf(flight), FLAT));
  }
});
