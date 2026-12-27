import { expect, test } from 'vitest';
import { EMPTY_HANDS, handle } from '../../core/grab.ts';
import { type Land, STILL, standAt, type Walker, walk } from '../../core/walk.ts';
import * as logic from './logic.ts';
import { type Cardboard, finish, gripOf, isRepaired, LAST_CRACK, start } from './logic.ts';
import { OBSTACLES } from './spots.ts';
import { PARTS } from './strip.ts';

type Way = readonly [right: number, ahead: number];

const land: Land = { heightAt: () => 0, obstacles: OBSTACLES };
const SECOND = 60;
const DOWN: Way = [0, -1];
const far: Walker = { ...STILL, z: 9 };
const front: Walker = { ...STILL, x: 0.2, z: 0.85, speedZ: -5 };
const back: Walker = { ...STILL, x: -0.2, z: -0.85, speedZ: 5 };

/** One step of somebody who holds nothing. */
const step = (card: Cardboard, visitor: Walker) => logic.step(card, visitor, false);

function wait(card: Cardboard, visitor = far, steps = SECOND): Cardboard {
  for (let i = 0; i < steps; i++) card = step(card, visitor);
  return card;
}
const bump = (card: Cardboard, visitor = front) => wait(step(card, visitor));

/** He runs from here in one direction with the real rules of walking. Says after how many seconds it is repaired. */
function push(x: number, z: number, right: number, ahead: number, most = 10): number {
  let visitor = standAt(x, z, land);
  let card = start;
  for (let i = 1; i <= most * SECOND; i++) {
    visitor = walk(visitor, { right, ahead, jump: false }, land);
    card = step(card, visitor);
    if (isRepaired(card)) return i / SECOND;
  }
  return Number.POSITIVE_INFINITY;
}

/** He does not understand it: he runs back and forth across it and jumps from time to time. */
function stumble(startX: number, startZ: number, row: number): number {
  let visitor = standAt(startX, startZ, land);
  let card = start;
  let side = -3;
  for (let i = 1; i <= 120 * SECOND; i++) {
    if (i % 114 === 0) side = -side;
    const right = Math.abs(side - visitor.x) < 0.25 ? 0 : Math.sign(side - visitor.x);
    const near = Math.abs(row - visitor.z) < 0.25 ? 0 : Math.sign(row - visitor.z);
    const long = Math.max(1, Math.hypot(right, near));
    const wish = { right: right / long, ahead: -near / long, jump: i % 24 === 0 };
    visitor = walk(visitor, wish, land);
    card = step(card, visitor);
    if (isRepaired(card)) return i / SECOND;
  }
  return Number.POSITIVE_INFINITY;
}

/** Somebody who plays with the real rules of his hands and his feet. */
function createPlayer(x: number, z: number) {
  let walker = standAt(x, z, land);
  let grasp = EMPTY_HANDS;
  let card = start;

  function play([right, ahead]: Way, holds: boolean, jump = false): void {
    const wish = { right, ahead, jump };
    const handled = handle(grasp, walker, holds ? { ...wish, grabs: 'near' } : wish, gripOf(card));
    grasp = handled.grasp;
    const next = walk(handled.walker, handled.wish, land);
    walker = grasp.isHolding ? { ...next, turn: handled.walker.turn } : next;
    card = logic.step(card, walker, grasp.isHolding);
  }
  return {
    get card() {
      return card;
    },
    run(way: Way, seconds: number, holds = false): void {
      for (let i = 0; i < seconds * SECOND; i++) play(way, holds, i % 24 === 0);
    },
  };
}

const tornOf = ({ strips }: Cardboard) => strips.map(({ torn }) => torn);

test('broken: he stands still while nobody touches him', () => {
  expect(isRepaired(start)).toBe(false);
  expect(tornOf(wait(start))).toEqual([0, 0, 0]);
  expect(wait(start).lean).toBe(0);
});

test('being repaired: he leans to whoever pulls, and one part after the other comes off', () => {
  const player = createPlayer(0.4, 3);
  player.run(DOWN, 1, true);
  expect(player.card.lean).toBeLessThan(-0.1);
  let before = 0;
  for (let i = 0; i < 4 * SECOND && player.card.cracks === 0; i++) {
    player.run(DOWN, 1 / SECOND, true);
    const torn = Math.max(...tornOf(player.card));
    expect(torn - before).toBeLessThanOrEqual(1);
    before = torn;
  }
  expect(before).toBe(PARTS);
  expect(player.card.cracks).toBe(1);
});

test('whoever lets go in the middle loses nothing, and can take it again later', () => {
  const player = createPlayer(0.4, 3);
  player.run(DOWN, 1.4, true);
  const torn = tornOf(player.card);
  expect(Math.max(...torn)).toBeGreaterThan(0);
  player.run(DOWN, 2);
  expect(tornOf(player.card)).toEqual(torn);
  player.run([0, 1], 1.8);
  player.run(DOWN, 8, true);
  expect(isRepaired(player.card)).toBe(true);
});

test('only the last strip throws the visitor over', () => {
  const softly = [0, 1, 2].map((cracks) => gripOf({ ...start, cracks })?.isSoft);
  expect(softly).toEqual([true, true, false]);
});

test('standing before him, running away from him or past him does not crack him', () => {
  expect(wait(start, { ...front, speedZ: 0 }).cracks).toBe(0);
  expect(wait(start, { ...front, speedZ: 5 }).cracks).toBe(0);
  expect(wait(start, { ...front, z: 2 }).cracks).toBe(0);
});

test('being repaired: a bump cracks him once and rocks him away from the visitor', () => {
  expect(wait(start, front, 8).lean).toBeGreaterThan(0.1);
  expect(wait(start, back, 8).lean).toBeLessThan(-0.1);
  expect(bump(start).cracks).toBe(1);
  expect(bump(bump(start)).cracks).toBe(2);
  expect(wait(bump(start), far, 600).lean).toBe(0);
});

test('trembling at his border counts as one bump, not as many', () => {
  let card = start;
  for (let i = 0; i < 20; i++) card = step(card, i % 2 ? far : front);
  expect(card.cracks).toBe(1);
});

test('repaired: the third bump throws him over, a second later all is well and stays so', () => {
  const falling = step(bump(bump(start)), front);
  expect(falling.cracks).toBe(LAST_CRACK);
  expect(isRepaired(falling)).toBe(false);
  const repaired = wait(falling, far, 2 * SECOND);
  expect(isRepaired(repaired)).toBe(true);
  expect(isRepaired(wait(repaired, front))).toBe(true);
});

test('one long push from the front or from behind is enough', () => {
  for (const x of [-1.1, -0.8, -0.4, 0, 0.4, 0.8, 1.1]) {
    expect(push(x, 6, 0, 1), `from the front at ${x}`).toBeLessThan(7);
    expect(push(x, -6, 0, -1), `from behind at ${x}`).toBeLessThan(7);
  }
});

test('who runs back and forth across it repairs it by chance', () => {
  for (const row of [-0.8, -0.4, 0, 0.4, 0.8]) {
    for (const [x, z] of [
      [0, 6],
      [-6, 3],
      [5, -4],
      [0, -6],
    ] as const) {
      const seconds = stumble(x, z, row);
      expect(seconds).toBeLessThan(40);
    }
  }
});

test('finished: from every state he falls, and soon all is well, twice is like once', () => {
  const falling = wait(step(bump(bump(start)), front), far, 10);
  for (const card of [start, step(start, front), bump(start), falling]) {
    const done = finish(card);
    expect(done.cracks).toBe(LAST_CRACK);
    expect(finish(done)).toBe(done);
    const later = wait(done, far, 1.5 * SECOND);
    expect(isRepaired(later)).toBe(true);
    expect(finish(later)).toBe(later);
  }
});
