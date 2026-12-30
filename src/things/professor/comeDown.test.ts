import { expect, test } from 'vitest';
import { NO_WISH, type Wish } from '../../core/input.ts';
import { STILL } from '../../core/walk.ts';
import { CAUGHT } from './guest.ts';
import { finish, start, step } from './logic.ts';
import { coveredAt, placeOf } from './lying.ts';
import { FACE } from './outline.ts';
import { seenFromHim } from './places.ts';
import { enter } from './player.ts';
import { DONE, SLAM, YANK } from './wayDown.ts';

const SECOND = 60;
const DOWN: Wish = { ...NO_WISH, ahead: -1 };
const RIGHT: Wish = { ...NO_WISH, right: 1 };
const HOLE = placeOf(FACE);

/** Somebody who has pulled until the board tips over. */
function tipOver(way?: Wish) {
  const player = enter(0.2, 5);
  player.pull(undefined, way);
  return player;
}

test('the board comes down on whoever has pulled at it, and his head bursts through the paper face', () => {
  for (const right of [0, 0.7, -0.7]) {
    const player = tipOver({ ...NO_WISH, right, ahead: -0.7 });
    expect(player.card.guest?.act.deed).toBe('cowers');
    expect(player.card.burst).toBe(0);
    player.fall(SLAM + 1);
    expect(player.card.burst).toBeGreaterThan(0);
    expect(player.card.guest?.act.deed).toBe('peeks');
    expect(player.him.x).toBeCloseTo(HOLE.x);
    expect(player.him.z).toBeCloseTo(HOLE.z);
  }
});

test('nothing moves him in one leap, and as soon as all is well he is free again', () => {
  const player = tipOver();
  player.fall(DONE + SECOND);
  expect(player.farthest).toBeLessThan(0.2);
  expect(player.card.guest).toBeNull();
  // Nobody has told him to go anywhere, so he has leapt out by himself and stands beside the board.
  expect(coveredAt(player.him)).toBeLessThan(0);
  expect(player.him.y).toBeCloseTo(0);
});

test('from the hole he can run in every direction', () => {
  for (let i = 0; i < 8; i++) {
    const player = tipOver();
    player.fall(SLAM + 40);
    const way = (i / 8) * Math.PI * 2;
    player.wait(SECOND, { ...NO_WISH, right: Math.sin(way), ahead: Math.cos(way) });
    const { x, z } = player.him;
    expect(Math.hypot(x - HOLE.x, z - HOLE.z), `${i}`).toBeGreaterThan(1);
    expect(player.farthest).toBeLessThan(0.2);
  }
});

test('whoever still holds the key with which he has pulled stays under it, whoever turns away is gone', () => {
  const stays = tipOver(DOWN);
  stays.fall(SLAM + 1, DOWN);
  expect(stays.card.burst).toBeGreaterThan(0);

  const flees = tipOver(DOWN);
  flees.fall(YANK, DOWN);
  flees.fall(SLAM + 1, RIGHT);
  expect(flees.card.burst).toBe(0);
  expect(coveredAt(flees.him)).toBeLessThan(0);
});

test('whoever has pulled from the side or from behind stays on his own', () => {
  const places = [RIGHT, { ...NO_WISH, ahead: 1 }].map((wish) => {
    const player = enter(0.2, 5);
    player.pull(() => player.card.haul.isHeld);
    player.wait(SECOND, { ...RIGHT, grabs: 'near' });
    player.pull(undefined, wish);
    expect(player.card).toMatchObject({ fallen: 1, guest: null });
    return seenFromHim(player.him).before;
  });
  expect(places[0]).toBeGreaterThan(0);
  expect(places[1]).toBeLessThan(0);
});

test('whoever runs in at the last moment goes through the paper face too', () => {
  const player = tipOver(DOWN);
  player.fall(YANK, DOWN);
  player.fall(CAUGHT - 12, RIGHT);
  expect(player.card.guest).toBeNull();
  player.fall(SLAM + 1, { ...NO_WISH, right: -1 });
  expect(player.card.burst).toBeGreaterThan(0);
  expect(player.him.x).toBeCloseTo(HOLE.x);
  expect(player.farthest).toBeLessThan(0.4);
});

test('it comes down in front of the nose of whoever stands there, and the wind pushes him away', () => {
  const player = enter(-2.4, 4.4);
  const before = coveredAt(player.him);
  expect(before).toBeLessThan(0);
  player.finish();
  player.fall(SLAM);
  expect(player.card.guest?.act.deed).toBe('braces');
  player.wait(2 * SECOND);
  expect(player.card).toMatchObject({ guest: null, burst: 0 });
  expect(coveredAt(player.him)).toBeLessThan(before - 0.5);
  const far = enter(0, 9);
  far.finish();
  far.fall(SLAM);
  expect(far.card.guest).toBeNull();
});

test('the paper face does not carry whoever steps on it later', () => {
  const player = enter(HOLE.x, 7);
  player.finish();
  player.wait(DONE);
  expect(player.card.burst).toBe(0);
  for (let i = 0; i < 3 * SECOND && !player.card.guest; i++)
    player.play({ ...NO_WISH, right: Math.sign(HOLE.x - player.him.x) * 0.1, ahead: 0.5 });
  expect(player.card.guest?.act.deed).toBe('peeks');
  expect(player.card.burst).toBeGreaterThan(DONE);
});

test('when the story takes the visitor away, he is on his own at once', () => {
  const away = { ...STILL, x: 30 };
  const player = enter(0.2, 5);
  player.pull(() => player.card.haul.tug !== null);
  const { haul } = step(player.card, away, false, { ...NO_WISH, grabs: 'near' });
  expect(haul).toMatchObject({ isHeld: false, tug: null });
  player.pull();
  expect(player.card.guest).not.toBeNull();
  expect(step(player.card, away, false).guest).toBeNull();
  expect(finish(start).guest).toBeNull();
});
