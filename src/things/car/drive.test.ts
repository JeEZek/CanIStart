import { expect, test } from 'vitest';
import type { Wish } from '../../core/input.ts';
import { type Land, STILL, type Walker, walk } from '../../core/walk.ts';
import { LAP, tiltOf } from './drive.ts';
import { type Car, finish, floorAt, isRepaired, start, step } from './logic.ts';
import { CAR, isInItsRoom, RADIUS, type Spot, seenFrom, standAt, unroll } from './road.ts';

const SECOND = 60;
const STANDS: Wish = { right: 0, ahead: 0, jump: false };
const FAR_AWAY: Spot = { x: 30, z: 30 };
/** Its wheels have just got round. */
const round: Car = { ...finish(start), isFinished: false };

interface Game {
  readonly car: Car;
  readonly walker: Walker;
}

/** The car drives while he stands there. `check` looks at every step. */
function drive(from: Car, { x, z }: Spot, steps: number, check = (_: Game) => {}): Game {
  let now: Game = { car: from, walker: { ...STILL, x, z } };
  for (let i = 0; i < steps; i++) {
    const { car, walker } = now;
    const heightAt: Land['heightAt'] = (right, near) =>
      Math.max(0, floorAt(car, walker, { x: right, z: near }));
    const next = walk(walker, STANDS, { heightAt, obstacles: [] });
    now = { car: step(car, next, false), walker: next };
    check(now);
  }
  return now;
}

/** Once it drives, nobody ever finds himself in it, and it neither stops nor stays in the air. */
function createCheck() {
  let inTheAir = 0;
  let before = round.way;
  return ({ car, walker }: Game) => {
    const { x, z } = seenFrom(standAt(car.way), walker);
    const isUnderIt = Math.abs(x) < CAR.long && Math.abs(z) < CAR.wide;
    // Only its wheels reach down so far, and its body is higher.
    if (isUnderIt) expect(car.y - walker.y).toBeGreaterThan(walker.y > 0.1 ? 0.5 : 1);
    if (isInItsRoom(unroll(car.way, walker))) expect(car.y - walker.y).toBeGreaterThan(0.5);
    inTheAir = car.y > 0 ? inTheAir + 1 : 0;
    expect(inTheAir).toBeLessThan(3 * SECOND);
    expect(car.way).toBeLessThan(before);
    before = car.way;
  };
}

test('it is repaired after its first happy lap', () => {
  const { car } = drive(round, FAR_AWAY, 2 * SECOND);
  expect(isRepaired(car)).toBe(false);
  const later = drive(car, FAR_AWAY, 2 * SECOND).car;
  expect(isRepaired(later)).toBe(true);
  expect(round.way - later.way).toBeGreaterThan(LAP);
});

test('first it hurries and turns over once in the air, and then it drives slowly for ever', () => {
  let highest = 0;
  let turned = 0;
  const { car } = drive(round, FAR_AWAY, 10 * SECOND, (now) => {
    highest = Math.max(highest, now.car.y);
    if (Math.abs(tiltOf(now.car) - Math.PI) < 0.3) turned = now.car.y;
  });
  expect(highest).toBeGreaterThan(2);
  expect(turned).toBeGreaterThan(1);
  const check = createCheck();
  const later = drive({ ...car, way: round.way - 1 }, FAR_AWAY, 60 * SECOND, check).car;
  expect(later).toMatchObject({ y: 0, flipped: 1 });
  expect(tiltOf(later)).toBeCloseTo(0);
  expect(round.way - later.way).toBeCloseTo(60 * 2.3, -1);
});

test('it leaps over whoever stands on the road, wherever that is', () => {
  for (let turn = -3; turn < 3; turn += 0.5)
    for (const out of [-1, -0.4, 0, 0.6, 1.1]) {
      const him = { x: Math.sin(turn) * (RADIUS + out), z: Math.cos(turn) * (RADIUS + out) };
      if (isInItsRoom(unroll(round.way, him), 0.4)) continue;
      let steps = 0;
      const check = createCheck();
      drive(round, him, 20 * SECOND, (now) => {
        check(now);
        if (Math.abs(unroll(now.car.way, him).x) > CAR.long) return;
        steps++;
        expect(now.car.y).toBeGreaterThan(1);
      });
      expect(steps).toBeGreaterThan(20);
    }
});
