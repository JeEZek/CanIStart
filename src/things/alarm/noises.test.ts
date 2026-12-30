import { expect, test } from 'vitest';
import { NO_WISH } from '../../core/input.ts';
import { STILL } from '../../core/walk.ts';
import type { NoiseName } from '../../shared/noise.ts';
import { actOf } from './act.ts';
import { asleep, step as stepRescue } from './crew/rescue.ts';
import { type Alarm, isRepaired, start, step } from './logic.ts';
import { noisesOfBell, noisesOfFiremen } from './noises.ts';

const visitor = { ...STILL, x: -0.3, z: 0.9 };

/** He takes the toe of the sock and always presses the arrow that lights up. Then he waits. */
function swing(seconds: number, isHeld = true): readonly NoiseName[] {
  const heard: NoiseName[] = [];
  let alarm: Alarm = start;
  for (let i = 0; i < seconds * 60; i++) {
    const before = alarm;
    const wish = { ...NO_WISH, right: alarm.does === 'swings' ? alarm.swing.way : 0 };
    alarm = step(alarm, actOf(alarm)?.walker ?? visitor, isHeld && i === 0, wish, () => 0);
    heard.push(...noisesOfBell(before, alarm).map(({ name }) => name));
  }
  expect(isRepaired(alarm)).toBe(isHeld);
  return heard;
}

test('broken: the bell with the sock in it is quiet', () => {
  expect(swing(10, false)).toEqual([]);
});

test('being repaired: with every good swing the sock slips, and with a pop it is out', () => {
  const heard = swing(4);
  const pops = heard.indexOf('alarm-pop');
  expect(heard.slice(0, pops).filter((name) => name === 'alarm-slip')).toHaveLength(3);
  expect(heard.slice(0, pops)).toContain('alarm-swing');
  expect(heard.slice(pops, pops + 3)).toEqual(['alarm-pop', 'alarm-bell', 'alarm-sock']);
});

test('repaired: the bell rings only a few times, and the sock flies to the sleeper and away again', () => {
  const heard = swing(12);
  const after = heard.slice(heard.indexOf('alarm-pop'));
  const count = (name: NoiseName) => after.filter((one) => one === name).length;
  expect(count('alarm-bell')).toBeGreaterThan(2);
  expect(count('alarm-bell')).toBeLessThan(7);
  expect(count('alarm-sock')).toBe(2);
  expect(count('alarm-bed')).toBe(1);
  expect(count('alarm-slip')).toBe(0);
});

test('repaired: one fireman falls out of his bed, both run, and the water comes in breaths', () => {
  const heard: NoiseName[] = [];
  let rescue = asleep;
  for (let i = 0; i < 25 * 60; i++) {
    const before = rescue;
    rescue = stepRescue(rescue, { x: 0, z: 9 });
    heard.push(...noisesOfFiremen(before, rescue).map(({ name }) => name));
  }
  const count = (name: NoiseName) => heard.filter((one) => one === name).length;
  expect(count('alarm-fall')).toBe(1);
  expect(count('alarm-squirt')).toBe(1);
  expect(count('alarm-water')).toBeGreaterThan(3);
  expect(count('alarm-step')).toBeGreaterThan(20);
  // In the end one of them lies down again.
  expect(heard.at(-1)).toBe('alarm-bed');
});
