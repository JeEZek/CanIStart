import { expect, test } from 'vitest';
import { NO_WISH, type Wish } from '../../core/input.ts';
import { coveredAt, placeOf } from './lying.ts';
import { FACE } from './outline.ts';
import { enter } from './player.ts';
import { DONE, SLAM } from './wayDown.ts';

const SECOND = 60;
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
