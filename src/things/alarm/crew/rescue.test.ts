import { expect, test } from 'vitest';
import { FIRES, isOut, leftOf } from '../fires.ts';
import type { Way } from '../ways.ts';
import { type Does, WAKES } from './firemen.ts';
import { asleep, type Rescue, step } from './rescue.ts';

type Him = (seconds: number, now: Rescue) => Way;

const aside: Him = () => ({ x: 0, z: 6 });

/** Everything from the first stroke of the bell, step by step. */
function ring(seconds: number, him: Him = aside): readonly Rescue[] {
  const all = [asleep];
  for (let i = 1; i <= seconds * 60; i++) {
    const last = all.at(-1) ?? asleep;
    all.push(step(last, him(i / 60, last)));
  }
  return all;
}

const secondsUntil = (all: readonly Rescue[], is: (now: Rescue) => boolean): number =>
  all.findIndex(is) / 60;
const does = (man: 0 | 1, what: Does) => (now: Rescue) => now.men[man].does === what;
const isAllOut = ({ aimed }: Rescue) => isOut(aimed);

test('one thing follows the other, and after fourteen seconds everything is out', () => {
  const all = ring(18);
  const times = [
    does(0, 'sits up'),
    does(1, 'takes off'),
    does(1, 'tumbles'),
    does(0, 'rolls'),
    ({ rolled }: Rescue) => rolled === 1,
    does(1, 'turns'),
    ({ bulge }: Rescue) => bulge > 0,
    ({ water }: Rescue) => water > 0,
    ...FIRES.map((_, fire) => (now: Rescue) => leftOf(fire, now.aimed) === 0),
    isAllOut,
    does(0, 'waves'),
    does(1, 'yawns'),
  ].map((is) => secondsUntil(all, is));
  times.forEach((time, i) => {
    expect(time, `${i}`).toBeGreaterThan(times[i - 1] ?? 0);
  });
  expect(secondsUntil(all, does(1, 'takes off'))).toBeCloseTo(WAKES.second, 1);
  expect(secondsUntil(all, isAllOut)).toBeGreaterThan(12);
  expect(secondsUntil(all, isAllOut)).toBeLessThan(14);
});

test('the water puts out one fire after the other', () => {
  for (const { aimed } of ring(18)) {
    const left = FIRES.map((_, fire) => leftOf(fire, aimed));
    // The next one still burns as long as anything is left of this one.
    left.forEach((much, i) => {
      if (much > 0) expect(left.slice(i + 1).every((other) => other === 1)).toBe(true);
    });
  }
});

test('they run like people: not faster, and never from one place to another one', () => {
  const all = ring(24);
  for (const man of [0, 1] as const) {
    const ways = all.map(({ men }, i) => {
      const last = all[i - 1]?.men[man] ?? men[man];
      return Math.hypot(men[man].x - last.x, men[man].z - last.z) * 60;
    });
    expect(Math.max(...ways)).toBeGreaterThan(2.5);
    expect(Math.max(...ways)).toBeLessThan(3.7);
  }
});

test('in the end one of them sleeps again, and nothing wakes him any more', () => {
  const all = ring(60);
  const [first, second] = all.at(-1)?.men ?? [];
  expect(first?.does).toBe('stands');
  expect(second?.does).toBe('sleeps');
  expect(all.slice(27 * 60).every(does(1, 'sleeps'))).toBe(true);
});

test.each([
  ['under the bell', () => ({ x: 0.2, z: -0.7 })],
  ['at the hydrant', () => ({ x: -2.33, z: -0.6 })],
  ['at the house', () => ({ x: 1.6, z: -0.6 })],
  ['in front of the bed', () => ({ x: 4.45, z: 0.05 })],
  ['always in front of the first one', (_, { men }) => ({ x: men[0].x + 0.4, z: men[0].z })],
  ['always in front of the second one', (_, { men }) => ({ x: men[1].x - 0.4, z: men[1].z })],
  ['everywhere', (now) => ({ x: 3 * Math.sin(now * 1.3), z: Math.cos(now * 2.1) - 0.5 })],
] satisfies [string, Him][])('whoever stands %s cannot stop them', (_, him) => {
  const all = ring(22, him);
  expect(secondsUntil(all, isAllOut)).toBeGreaterThan(0);
  expect(secondsUntil(all, isAllOut)).toBeLessThan(16.5);
});
