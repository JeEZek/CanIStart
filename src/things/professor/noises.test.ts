import { expect, test } from 'vitest';
import { STILL } from '../../core/walk.ts';
import type { NoiseName } from '../../shared/noise.ts';
import { finish, isRepaired, start, step } from './logic.ts';
import { noisesOf } from './noises.ts';
import { enter } from './player.ts';

/** Kirill lets it fall, and the visitor stands here. */
function fall(x: number, z: number): readonly NoiseName[] {
  const heard: NoiseName[] = [];
  let card = finish(start);
  heard.push(...noisesOf(start, card).map(({ name }) => name));
  while (!isRepaired(card)) {
    const before = card;
    card = step(card, { ...STILL, x, z }, false);
    heard.push(...noisesOf(before, card).map(({ name }) => name));
  }
  return heard;
}

test('broken: nobody pulls at the rope, so nothing is heard', () => {
  const now = step(start, { ...STILL, z: 9 }, false);
  expect(noisesOf(start, now)).toEqual([]);
});

test('being repaired: the rope gets tight, and with every swing the board knocks, louder and louder', () => {
  const player = enter(0, 6);
  const knocks: number[] = [];
  let takes = 0;
  let before = player.card;
  player.pull(() => {
    for (const { name, loud = 1 } of noisesOf(before, player.card)) {
      if (name === 'take') takes++;
      if (name === 'professor-knock') knocks.push(loud);
    }
    before = player.card;
    return before.fallen > 0;
  });
  expect(takes).toBeGreaterThan(0);
  expect(knocks.length).toBeGreaterThan(1);
  expect(knocks).toEqual([...knocks].sort((one, other) => one - other));
});

test('repaired: it falls and slams on the ground, and after each bounce it is softer', () => {
  expect(fall(0, 40)).toEqual([
    'professor-tip',
    'professor-fall',
    'professor-paper',
    'professor-slam',
    'professor-slam',
    'professor-slam',
    'professor-land',
  ]);
});

test('repaired: whoever stands below it goes through the paper, and out of the hole again', () => {
  const heard = fall(-0.5, 3);
  expect(heard).toContain('professor-burst');
  expect(heard.indexOf('professor-burst')).toBeLessThan(heard.indexOf('professor-slam'));
});
