import { expect, test } from 'vitest';
import { type Land, STILL, standAt, type Walker, walk } from '../../core/walk.ts';
import { type Cardboard, finish, isRepaired, LAST_CRACK, start, step } from './logic.ts';
import { OBSTACLES } from './spots.ts';

const land: Land = { heightAt: () => 0, obstacles: OBSTACLES };
const SECOND = 60;
const far: Walker = { ...STILL, z: 9 };
const front: Walker = { ...STILL, x: 0.2, z: 0.85, speedZ: -5 };
const back: Walker = { ...STILL, x: -0.2, z: -0.85, speedZ: 5 };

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

test('broken: he stands still while nobody touches him', () => {
  expect(isRepaired(start)).toBe(false);
  expect(wait(start)).toBe(start);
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
  expect(wait(repaired, front)).toBe(repaired);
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
