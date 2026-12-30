import { expect, test } from 'vitest';
import { isNear, stretchOf } from '../../core/grab.ts';
import { NO_WISH, type Wish } from '../../core/input.ts';
import { STILL } from '../../core/walk.ts';
import { gripOf, isRepaired, start, step } from './logic.ts';
import { enter } from './player.ts';
import { LIES } from './reach.ts';
import { HOLD_ON, WALK_BACK } from './texts.ts';
import { DONE, TIPS } from './wayDown.ts';

const SECOND = 60;
/** From the front, from both sides and from behind. */
const PLACES = [
  [0, 6],
  [-5, 1],
  [5, 2],
  [-3.5, -3],
  [0.4, -3],
] as const;

test('broken: he stands still while nobody pulls at the rope', () => {
  const player = enter(0, 9);
  player.wait(10 * SECOND);
  const { lean, tilt, haul, fallen } = player.card;
  expect([lean.at, tilt.at, fallen]).toEqual([0, 0, 0]);
  expect(haul.end).toEqual(LIES);
  expect(isRepaired(player.card)).toBe(false);
});

test('broken: running against him and jumping there only makes the people nervous', () => {
  for (const [x, z] of PLACES) {
    const player = enter(x, z);
    let thrill = 0;
    for (let i = 0; i < 4 * SECOND; i++) {
      const { him } = player;
      const far = Math.hypot(him.x, him.z);
      player.play({ right: -him.x / far, ahead: him.z / far, jump: i % 24 === 0 });
      thrill = Math.max(thrill, player.card.thrill);
    }
    expect(player.card.lean.at).toBe(0);
    expect(thrill).toBeGreaterThan(0.5);
  }
});

test('he takes the rope at its end and nowhere else', () => {
  const at = (x: number, z: number) => {
    const visitor = { ...STILL, x, z };
    const grip = gripOf(step(start, visitor, false));
    if (!grip) throw new Error('there is no rope');
    return { isNoticed: isNear(grip, visitor), isTight: stretchOf(grip, visitor) > 0 };
  };
  expect(at(LIES.x, LIES.z + 5).isNoticed).toBe(false);
  expect(at(LIES.x + 2, LIES.z + 2).isNoticed).toBe(true);
  expect(at(LIES.x, LIES.z + 0.5)).toEqual({ isNoticed: true, isTight: false });
  // Nobody reaches it through the pedestal. From its ends he slides around it.
  expect(at(LIES.x, -1).isNoticed).toBe(false);
  expect(at(-0.6, -0.9).isNoticed).toBe(false);
  expect(at(2.2, -0.8).isNoticed).toBe(true);
  const player = enter(LIES.x + 2, LIES.z + 2);
  player.play({ ...NO_WISH, grabs: 'near' });
  expect(player.card.haul.isHeld).toBe(false);
  player.pull(() => player.card.haul.isHeld);
  expect(Math.hypot(player.him.x - LIES.x, player.him.z - LIES.z)).toBeLessThan(0.8);
  expect(gripOf(player.card)?.whenHeld).toBe(WALK_BACK);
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

test('whoever lets go in the middle loses only what he has won, and can take it again', () => {
  const player = enter(0.4, 5);
  player.pull(() => player.card.lean.at < -TIPS / 2);
  player.play(NO_WISH);
  expect(player.card.haul).toMatchObject({ isHeld: false, tug: null });
  for (let i = 0; i < 5 * SECOND; i++) {
    player.play(NO_WISH);
    expect(player.card.lean.at).toBeLessThanOrEqual(0);
  }
  expect(player.card.lean.at).toBeCloseTo(0);
  expect(player.card.haul.end.y).toBeCloseTo(LIES.y);
  player.pull();
  player.fall(DONE);
  expect(isRepaired(player.card)).toBe(true);
});

test('whoever only holds the tight rope hears what to do, and the board comes back slowly', () => {
  const player = enter(0.4, 5);
  player.pull(() => player.card.lean.at < -TIPS / 2);
  expect(player.card.haul.tug?.act.hint).toBeUndefined();
  const { lean } = player.card;
  const holds: Wish = { ...NO_WISH, grabs: 'near' };
  player.wait(6, holds);
  expect(player.card.haul.tug?.act.hint).toBe(HOLD_ON);
  player.wait(SECOND, holds);
  expect(player.card.lean.at).toBeGreaterThan(lean.at);
  expect(player.card.haul).toMatchObject({ isHeld: true, tug: null });
});

test('repaired: from every side, and whatever way he pulls', () => {
  const ways = [undefined, { ...NO_WISH, ahead: -1 }, { ...NO_WISH, right: 1 }];
  for (const [x, z] of PLACES)
    for (const way of ways) {
      const player = enter(x, z);
      player.pull(undefined, way);
      expect(player.card.fallen, `from ${x}, ${z}`).toBe(1);
      player.fall(DONE);
      expect(isRepaired(player.card)).toBe(true);
      expect(gripOf(player.card)).toBeNull();
    }
});

test('finished: from every state the board falls, and soon all is well, twice is like once', () => {
  const last = enter(0.4, 5);
  last.pull();
  last.fall(DONE + SECOND);
  for (let steps = 0; steps < last.card.steps; steps += 20) {
    const player = enter(0.4, 5);
    player.pull(() => player.card.steps >= steps || player.card.fallen > 0);
    while (player.card.steps < steps) player.play(NO_WISH);
    player.finish();
    const { card } = player;
    player.finish();
    expect(player.card).toBe(card);
    expect(gripOf(card)).toBeNull();
    player.wait(DONE);
    expect(isRepaired(player.card), `after ${steps} steps`).toBe(true);
    player.wait(SECOND);
    expect(player.card.guest).toBeNull();
  }
});
