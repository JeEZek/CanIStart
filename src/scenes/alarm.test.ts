import { expect, test } from 'vitest';
import { readModels } from '../../tests/models.ts';
import type { Act } from '../core/act.ts';
import { NO_WISH, shorten, type Wish } from '../core/input.ts';
import { heightAt } from '../world/map.ts';
import { createGrabbing } from './grabbing.ts';
import { createMoving } from './moving.ts';
import { PLACES } from './places.ts';
import { putDown } from './placing.ts';
import type { Story } from './story.ts';

// The signs are written on a canvas. Nobody reads them here.
Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => null }) } });

/** Nobody looks at the bell here, so it never changes its model. */
const models = await readModels();
const { x: bellX, z: bellZ } = PLACES.alarm;
const RUNS: Story = { chapter: 'runs', steps: 1 };
/** At the end of a jump he sets his foot down from so high, and he runs meanwhile. Nothing moves him farther in one step. */
const FARTHEST = 0.34;

interface Game {
  readonly seconds: number;
  readonly act: Act | null;
}
type Player = (game: Game) => Wish;

/** The bell with the real rules of running, grabbing and being taken along. */
function open() {
  const things = putDown([PLACES.alarm], models);
  const [alarm] = things.all;
  if (!alarm) throw new Error('There is no bell.');
  const grabbing = createGrabbing(things.all);
  const him = createMoving(things, grabbing, { heightAt, obstacles: things.obstacles }, false);
  const see = () => ({ x: him.now.x - bellX, y: him.now.y - alarm.height, z: him.now.z - bellZ });
  let at = see();
  let farthest = 0;
  const step = (wish: Wish) => {
    him.step(RUNS, wish);
    things.step(him.now, grabbing.held, wish);
    const now = see();
    farthest = Math.max(farthest, Math.hypot(now.x - at.x, now.y - at.y, now.z - at.z));
    at = now;
  };
  return {
    him,
    /** Where he is, seen from the bell. */
    get at() {
      return at;
    },
    /** So far something has moved him in one step. */
    get farthest() {
      return farthest;
    },
    /** Runs to a place beside the bell. */
    runTo(x: number, z: number) {
      for (let i = 0; i < 1500 && Math.hypot(x - at.x, z - at.z) > 0.4; i++)
        step({ ...shorten((x - at.x) * 9, (at.z - z) * 9), jump: false });
    },
    /** Plays for so many seconds, and says when the sock came out. */
    play(player: Player, seconds: number): number {
      let repairedAt = Number.POSITIVE_INFINITY;
      for (let i = 1; i <= seconds * 60; i++) {
        step(player({ seconds: i / 60, act: him.act }));
        if (alarm.thing.isRepaired) repairedAt = Math.min(repairedAt, i / 60);
      }
      return repairedAt;
    },
  };
}

/** Holds space until he hangs there, and then presses the arrow that lights up. */
const arrows: Player = ({ act }) =>
  act?.arrow
    ? { ...NO_WISH, right: act.arrow.to }
    : { ...NO_WISH, grabs: act ? undefined : 'near' };
/** Presses on the toe with the mouse or a finger, never lets go and pulls it to and fro. */
const drags: Player = ({ act }) => ({
  ...NO_WISH,
  right: (act?.arrow?.to ?? 0) * 0.6,
  grabs: 'far',
});

/** Presses any keys for any time, but always the same ones for the same number. */
function wild(seed: number): Player {
  let dice = seed;
  const roll = () => {
    dice = (dice * 16807) % 2147483647;
    return dice / 2147483647;
  };
  let wish: Wish = NO_WISH;
  let until = 0;
  return ({ seconds }) => {
    if (seconds < until) return { ...wish, jump: false };
    until = seconds + 0.1 + roll() * 0.9;
    const angle = (Math.floor(roll() * 8) * Math.PI) / 4;
    const runs = roll() < 0.8 ? 1 : 0;
    const isHeld = roll() < 0.6;
    const ways = { right: Math.sin(angle) * runs, ahead: Math.cos(angle) * runs, jump: isHeld };
    wish = isHeld ? { ...ways, grabs: 'near' } : ways;
    return wish;
  };
}

test.each([
  ['the arrows', arrows],
  ['the mouse or a finger', drags],
])('whoever takes the sock and swings with %s gets it out, from all sides', (_, player) => {
  for (const [x, z] of [
    [0, 2.5],
    [-3, 1.5],
    [2.5, 1],
    [-0.6, -3],
  ] as const) {
    const game = open();
    game.runTo(x, z);
    expect(game.play(player, 7), `from ${x}, ${z}`).toBeLessThan(5);
    expect(game.farthest).toBeLessThan(FARTHEST);
    expect(game.him.act).toBeNull();
    expect(game.at.y).toBeLessThan(0.5);
  }
});

test('while he swings to and fro, the place that the camera looks at stands still in front of the bell', () => {
  const game = open();
  game.runTo(0, 2.5);
  game.play(arrows, 1);
  const places = Array.from({ length: 100 }, () => {
    game.play(arrows, 1 / 60);
    return { x: game.him.now.x, looksAt: game.him.act?.around };
  });
  const xs = places.map(({ x }) => x);
  expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(3);
  for (const { looksAt } of places) {
    expect(looksAt?.x).toBeCloseTo(bellX, 0);
    expect(looksAt?.z).toBe(places[0]?.looksAt?.z);
  }
});

test('whatever somebody does, he never hangs there for ever and never jumps to another place', () => {
  for (let i = 1; i <= 8; i++) {
    const game = open();
    game.runTo(0, 2.5);
    game.play(wild(i * 7919), 20);
    expect(game.farthest, `player ${i}`).toBeLessThan(FARTHEST);
    // Then he has enough of it and runs away to the camera.
    const from = game.at.z;
    game.play(() => NO_WISH, 1 / 3);
    game.play(() => ({ ...NO_WISH, ahead: -1 }), 2.5);
    expect(game.him.act, `player ${i}`).toBeNull();
    expect(game.at.z, `player ${i}`).toBeGreaterThan(from + 2);
  }
});
