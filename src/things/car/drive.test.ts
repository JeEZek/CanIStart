import { expect, test } from 'vitest';
import type { Wish } from '../../core/input.ts';
import { type Land, STILL, type Walker, walk } from '../../core/walk.ts';
import { LAP } from './drive.ts';
import { type Car, finish, floorAt, isRepaired, start, step } from './logic.ts';
import { isInItsRoom, pointFrom, type Spot, standAt, unroll } from './road.ts';

const SECOND = 60;
const STANDS: Wish = { right: 0, ahead: 0, jump: false };
const FAR_AWAY: Spot = { x: 30, z: 30 };
/** Its wheels have just got round. */
const round: Car = { ...finish(start), isFinished: false };

interface Game {
  readonly car: Car;
  readonly walker: Walker;
}

/** The car drives while he stands there. */
function drive(from: Car, { x, z }: Spot, steps: number): Game {
  let now: Game = { car: from, walker: { ...STILL, x, z } };
  for (let i = 0; i < steps; i++) {
    const { car, walker } = now;
    const heightAt: Land['heightAt'] = (right, near) =>
      Math.max(0, floorAt(car, walker, { x: right, z: near }));
    const next = walk(walker, STANDS, { heightAt, obstacles: [] });
    now = { car: step(car, next, false), walker: next };
  }
  return now;
}

test('it is repaired after its first happy lap', () => {
  const { car } = drive(round, FAR_AWAY, 2 * SECOND);
  expect(isRepaired(car)).toBe(false);
  const later = drive(car, FAR_AWAY, 2 * SECOND).car;
  expect(isRepaired(later)).toBe(true);
  expect(round.way - later.way).toBeGreaterThan(LAP);
});

test('first it hurries, and then it drives slowly for ever', () => {
  const { car } = drive(round, FAR_AWAY, 10 * SECOND);
  const later = drive(car, FAR_AWAY, 60 * SECOND).car;
  expect(car.way - later.way).toBeCloseTo(60 * 2.3, -1);
});

test('it waits for whoever stands before it, and drives on as soon as he is gone', () => {
  const him = pointFrom(standAt(round.way - LAP / 2), { x: 0, y: 0, z: 0 });
  const { car } = drive(round, him, 10 * SECOND);
  expect(isInItsRoom(unroll(car.way, him))).toBe(false);
  expect(round.way - car.way).toBeLessThan(LAP / 2);
  expect(isRepaired(drive(car, FAR_AWAY, 4 * SECOND).car)).toBe(true);
});
