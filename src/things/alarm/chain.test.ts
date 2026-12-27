import { expect, test } from 'vitest';
import type { Point } from '../../core/grab.ts';
import { STILL } from '../../core/walk.ts';
import { type Chain, endOf, hangDown, ROPE, swingChain } from './chain.ts';

const TIE: Point = { x: 0, y: 2.8, z: 0 };
const LONG = ROPE.parts * ROPE.part + ROPE.handle;
const far = { ...STILL, x: 9 };

function play(chain: Chain, hands: Point | null, steps: number, visitor = far): Chain {
  let now = chain;
  for (let i = 0; i < steps; i++)
    now = swingChain(now, { tie: TIE, hands, catches: 0.3, visitor, wind: 0 });
  return now;
}

/** How far its knots are from the straight line between both ends, at most. */
function bendOf({ knots }: Chain): number {
  const end = knots.at(-1) ?? TIE;
  return Math.max(
    ...knots.map(({ x, y }) => {
      const part = (TIE.y - y) / (TIE.y - end.y);
      return Math.abs(x - end.x * part);
    }),
  );
}

test('nobody holds it: the rope hangs straight down and stays there', () => {
  const chain = play(hangDown(TIE), null, 300);
  expect(endOf(chain).y).toBeCloseTo(TIE.y - LONG);
  expect(bendOf(chain)).toBeCloseTo(0);
});

test('held near the bell it hangs through, pulled away it is nearly straight and gets longer', () => {
  const near = play(hangDown(TIE), { x: 0.6, y: 0.63, z: 0 }, 120);
  expect(endOf(near).x).toBeCloseTo(0.6);
  expect(bendOf(near)).toBeGreaterThan(0.12);
  expect(near.part).toBe(ROPE.part);
  const tight = play(near, { x: 2.6, y: 0.63, z: 0 }, 120);
  expect(bendOf(tight)).toBeLessThan(0.06);
  expect(tight.part).toBeGreaterThan(ROPE.part * 1.2);
});

test('let go, it swings past the bell, gets short again and calms down', () => {
  let chain = play(hangDown(TIE), { x: 2.6, y: 0.63, z: 0 }, 120);
  let least = 0;
  for (let i = 0; i < 1200; i++) {
    chain = play(chain, null, 1);
    least = Math.min(least, endOf(chain).x);
    expect(endOf(chain).y).toBeGreaterThan(0);
  }
  expect(least).toBeLessThan(-0.3);
  expect(chain.part).toBeCloseTo(ROPE.part);
  expect(endOf(chain).x).toBeCloseTo(0, 1);
});

test('whoever runs through it only brushes it aside, it does not come along', () => {
  let chain = hangDown(TIE);
  let widest = 0;
  for (let i = 0; i < 60; i++) {
    const x = i * 0.063 - 1.5;
    chain = play(chain, null, 1, { ...STILL, x, turn: Math.PI / 2 });
    const end = endOf(chain);
    expect(Math.hypot(end.x - x, end.z)).toBeGreaterThan(0.25);
    widest = Math.max(widest, Math.hypot(end.x, end.z));
  }
  expect(widest).toBeGreaterThan(0.25);
  expect(widest).toBeLessThan(0.7);
});
