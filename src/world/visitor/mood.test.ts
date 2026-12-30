import { describe, expect, test } from 'vitest';
import type { Deed } from '../../core/act.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { RUN_SPEED, STILL, type Walker } from '../../core/walk.ts';
import { createMood } from './mood.ts';
import { STEP_LENGTH } from './moves.ts';

const RUNS: Walker = { ...STILL, speedZ: RUN_SPEED };
const HAND_IS_UP = 2;

/** Shows him for some seconds, step by step, and says how he stands then. */
function play(seconds: number, at: (now: number) => Walker, wonders = false) {
  const mood = createMood();
  let before = at(0);
  let pose = mood.pose(before, before, 1, 0, wonders);
  for (let now = 0; now < seconds; now += STEP_SECONDS) {
    const walker = at(now);
    pose = mood.pose(before, walker, 1, now, wonders);
    before = walker;
  }
  return pose;
}

describe('the visitor', () => {
  test('puts one leg forward and the other one back when he runs', () => {
    const { left, right } = play(1, (now) => ({ ...RUNS, way: now > 0.9 ? STEP_LENGTH / 2 : now }));
    expect(left.thigh).toBeGreaterThan(0.8);
    expect(right.thigh).toBeLessThan(-0.5);
    expect(left.arm).toBeLessThan(right.arm);
  });

  test('throws both arms up in the air', () => {
    const { left, right } = play(0.4, () => ({ ...STILL, rise: 3 }));
    expect(left.arm).toBeGreaterThan(HAND_IS_UP);
    expect(right.arm).toBeGreaterThan(HAND_IS_UP);
  });

  test('bends his knees when he lands and stands up again', () => {
    const jump = (now: number) => (now < 0.5 ? { ...STILL, rise: -5 } : STILL);
    expect(play(0.6, jump).body.high).toBeLessThan(-0.02);
    expect(play(1.6, jump).body.high).toBeCloseTo(0, 1);
  });

  test('scratches his head when he wonders or stands still for a while', () => {
    expect(play(1, () => STILL, true).left.arm).toBeGreaterThan(HAND_IS_UP);
    expect(play(1, () => STILL).left.arm).toBeLessThan(1);
    expect(play(2.5, () => STILL).left.arm).toBeGreaterThan(HAND_IS_UP);
    expect(play(2.5, () => RUNS).left.arm).toBeLessThan(1);
  });

  test('changes softly from one deed to the next, his leg never jumps', () => {
    const mood = createMood();
    const legAt = (deed: Deed, now: number) => {
      const act = { deed, walker: STILL, part: 0 };
      return mood.pose(STILL, STILL, 1, now, false, undefined, act).right.thigh;
    };
    const legs = Array.from({ length: 120 }, (_, i) =>
      legAt(i < 60 ? 'rides' : 'picnics', i * STEP_SECONDS),
    );
    expect(legs[59]).toBeLessThan(-0.8);
    expect(legs[119]).toBeGreaterThan(1.3);
    const steps = legs.map((leg, i) => Math.abs(leg - (legs[i - 1] ?? leg)));
    expect(Math.max(...steps)).toBeLessThan(0.6);
  });
});
