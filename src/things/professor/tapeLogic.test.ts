import { expect, test } from 'vitest';
import { EMPTY_HANDS, handle, isNear } from '../../core/grab.ts';
import { type Land, STILL, standAt, type Walker, walk } from '../../core/walk.ts';
import { FALL_STEPS, leanAt } from './fall.ts';
import { ENDS, OBSTACLES } from './spots.ts';
import { PARTS } from './strip.ts';
import { type Cardboard, finish, gripOf, holding, isRepaired, start, step } from './tapeLogic.ts';

type Way = readonly [right: number, ahead: number];

const SECOND = 60;
const land: Land = { heightAt: () => 0, obstacles: OBSTACLES };
const far: Walker = { ...STILL, z: 9 };
const DOWN: Way = [0, -1];
const SLANTED = Math.SQRT1_2;

function wait(card: Cardboard, visitor = far, steps = SECOND): Cardboard {
  let now = card;
  for (let i = 0; i < steps; i++) now = step(now, visitor, false);
  return now;
}

/** The way to the free place before him, around the pedestal. */
function toTheFront({ x, z }: Walker): Way {
  if (z < 1 && Math.abs(x) < 3) return [x < 0 ? -1 : 1, 0];
  const away = Math.hypot(x, 3.2 - z) || 1;
  return [-x / away, (z - 3.2) / away];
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
    card = step(card, walker, grasp.isHolding);
  }
  return {
    get card() {
      return card;
    },
    run(way: Way, seconds: number, holds = false): void {
      for (let i = 0; i < seconds * SECOND; i++) play(way, holds, i % 24 === 0);
    },
    /** Holds what is orange and pulls it this way. If there is nothing he goes to the front. Says how many seconds he needs. */
    repair(wayAt: (seconds: number) => Way): number {
      for (let i = 0; i < 90 * SECOND; i++) {
        if (isRepaired(card)) return i / SECOND;
        const grip = gripOf(card);
        const pulls = grasp.isHolding || (grip !== null && isNear(grip, walker));
        play(pulls ? wayAt(i / SECOND) : toTheFront(walker), pulls);
      }
      return Number.POSITIVE_INFINITY;
    },
  };
}

const tornOf = ({ strips }: Cardboard) => strips.map(({ torn }) => torn);

test('broken: three strips of tape hold him, and he stands still while nobody touches him', () => {
  expect(holding(start)).toBe(3);
  expect(isRepaired(wait(start))).toBe(false);
  expect(wait(start).lean).toEqual(start.lean);
});

test('running against him and jumping before him only makes him rock a little', () => {
  for (const [x, z] of [
    [0.3, 4],
    [-0.8, 4],
    [0.2, -4],
  ] as const) {
    const player = createPlayer(x, z);
    let most = 0;
    for (let i = 0; i < 40; i++) {
      player.run([0, Math.sign(z)], 0.2);
      most = Math.max(most, Math.abs(player.card.lean.at));
    }
    expect(tornOf(player.card)).toEqual([0, 0, 0]);
    expect(most).toBeGreaterThan(0.03);
    expect(most).toBeLessThan(0.15);
  }
});

test('being repaired: he leans to whoever pulls, and one part after the other comes off', () => {
  const player = createPlayer(0.4, 3);
  player.run(DOWN, 1, true);
  expect(player.card.lean.at).toBeLessThan(-0.1);
  let before = 0;
  for (let i = 0; i < 4 * SECOND && holding(player.card) === 3; i++) {
    player.run(DOWN, 1 / SECOND, true);
    const torn = Math.max(...tornOf(player.card));
    expect(torn - before).toBeLessThanOrEqual(1);
    before = torn;
  }
  expect(before).toBe(PARTS);
  expect(holding(player.card)).toBe(2);
});

test('whoever lets go in the middle loses nothing, and can take it again later', () => {
  const player = createPlayer(0.4, 3);
  player.run(DOWN, 1.4, true);
  const torn = tornOf(player.card);
  expect(Math.max(...torn)).toBeGreaterThan(0);
  player.run(DOWN, 2);
  expect(tornOf(player.card)).toEqual(torn);
  wait(player.card).strips.forEach(({ end }, i) => {
    expect(end.x).toBeCloseTo(ENDS[i]?.x ?? 0);
  });
  expect(player.repair(() => DOWN)).toBeLessThan(12);
});

test('only the last strip throws the visitor over', () => {
  const without = (gone: number): Cardboard => ({
    ...start,
    strips: start.strips.map((strip, i) => (i < gone ? { ...strip, torn: PARTS } : strip)),
    chosen: 2,
  });
  expect([0, 1, 2].map((gone) => gripOf(without(gone))?.isSoft)).toEqual([true, true, false]);
});

test('nobody reaches the tape through the pedestal', () => {
  const at = (x: number, z: number) => gripOf(step(start, { ...STILL, x, z }, false));
  expect(at(0.6, -1)).toBeNull();
  expect(at(-0.6, 1.5)).not.toBeNull();
  expect(at(-3, -1)).not.toBeNull();
  expect(at(3, 0)).not.toBeNull();
});

test('repaired: it takes some seconds to pull everything off, in any direction and from any side', () => {
  const ways: Way[] = [DOWN, [-1, 0], [1, 0], [-SLANTED, -SLANTED], [SLANTED, -SLANTED]];
  for (const way of ways)
    for (const [x, z] of [
      [0, 6],
      [-5, 1],
      [5, 2],
      [-3.5, -3],
    ] as const) {
      const seconds = createPlayer(x, z).repair(() => way);
      expect(seconds, `${way} from ${x}, ${z}`).toBeGreaterThan(7);
      expect(seconds, `${way} from ${x}, ${z}`).toBeLessThan(20);
    }
});

test('repaired: also by somebody who runs somewhere else every second', () => {
  for (const [x, z] of [
    [0, 6],
    [-5, 1],
    [5, 2],
  ] as const) {
    const seconds = createPlayer(x, z).repair((now) => {
      const turn = Math.round(Math.sin(Math.floor(now) * 78.2 + x) * 100) * (Math.PI / 4);
      return [Math.sin(turn), Math.cos(turn)];
    });
    expect(seconds, `from ${x}, ${z}`).toBeLessThan(45);
  }
});

test('repaired: he swings back, falls on his back, and when the real one stands there all is well', () => {
  const pulled: Cardboard = { ...finish(start), lean: { at: -0.4, speed: 0 } };
  const way = Array.from({ length: FALL_STEPS + 1 }, (_, i) => leanAt(-0.4, i));
  expect(way[0]).toBeCloseTo(-0.4);
  expect(way.at(-1)).toBeCloseTo(Math.PI / 2);
  way.slice(1).forEach((lean, i) => {
    expect(lean).toBeGreaterThan(way[i] ?? 0);
  });
  expect(isRepaired(wait(pulled, far, FALL_STEPS))).toBe(false);
  expect(isRepaired(wait(pulled, far, 2 * SECOND))).toBe(true);
});

test('finished: from every state he falls, and soon all is well, twice is like once', () => {
  const player = createPlayer(0.4, 3);
  const states = [start];
  for (let i = 0; i < 40; i++) {
    player.run(DOWN, 0.3, true);
    states.push(player.card);
  }
  expect(isRepaired(player.card)).toBe(true);
  for (const card of states) {
    const done = finish(card);
    expect(holding(done)).toBe(0);
    expect(finish(done)).toBe(done);
    expect(isRepaired(wait(done, far, 2 * SECOND))).toBe(true);
  }
});
