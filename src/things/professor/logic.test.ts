import { expect, test } from 'vitest';
import { isRepaired } from './logic.ts';
import { enter } from './player.ts';
import { LIES } from './reach.ts';
import { TIPS } from './wayDown.ts';

const SECOND = 60;

test('broken: he stands still while nobody pulls at the rope', () => {
  const player = enter(0, 9);
  player.wait(10 * SECOND);
  const { lean, tilt, haul, fallen } = player.card;
  expect([lean.at, tilt.at, fallen]).toEqual([0, 0, 0]);
  expect(haul.end).toEqual(LIES);
  expect(isRepaired(player.card)).toBe(false);
});

test('being repaired: he hangs on the tight rope for two seconds, and the board swings farther and farther', () => {
  const player = enter(0.4, 5);
  player.pull(() => player.card.haul.tug !== null);
  const leans: number[] = [];
  player.pull(() => {
    leans.push(-player.card.lean.at);
    return player.card.fallen > 0;
  });
  expect(leans.length).toBeGreaterThan(1.8 * SECOND);
  expect(leans.length).toBeLessThan(2.6 * SECOND);
  const most = [0.25, 0.5, 0.75, 1].map((part) => Math.max(...leans.slice(0, leans.length * part)));
  expect(most).toEqual(most.toSorted((one, other) => one - other));
  expect(most[0]).toBeLessThan(TIPS / 3);
  leans.slice(1).forEach((lean, i) => {
    expect(Math.abs(lean - (leans[i] ?? 0))).toBeLessThan(0.02);
  });
});
