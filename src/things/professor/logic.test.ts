import { expect, test } from 'vitest';
import { STILL, type Walker } from '../../core/walk.ts';
import { type Cardboard, finish, isRepaired, LAST_CRACK, start, step } from './logic.ts';

const SECOND = 60;
const far: Walker = { ...STILL, z: 9 };
const front: Walker = { ...STILL, x: 0.2, z: 0.85, speedZ: -5 };
const back: Walker = { ...STILL, x: -0.2, z: -0.85, speedZ: 5 };

function wait(card: Cardboard, visitor = far, steps = SECOND): Cardboard {
  for (let i = 0; i < steps; i++) card = step(card, visitor);
  return card;
}
const bump = (card: Cardboard, visitor = front) => wait(step(card, visitor));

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
