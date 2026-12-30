import type { Walker } from '../../core/walk.ts';
import { ahead, awayFrom, type HeightAt, stayInside, wayTo } from './pool.ts';
import type { Lake } from './state.ts';
import { type Swimmer, swimTo, takeOff } from './swimmer.ts';

/** All of them leap over him together, one behind the other. In steps after the last one has come out. */
const TOGETHER = { gathers: 4, leaps: 92, later: 7, aside: 2.7, peak: 3.1, long: 66, speed: 7 };
/** At the top of this leap everything is right again. */
export const REPAIRED = TOGETHER.leaps + 34;
/** Then they swim around for a while. */
const CALM = REPAIRED + 200;
/** Afterwards each of them leaps from time to time, one fish after the other. */
const HOPS = { every: 660, later: 110, long: 50, peak: 1.05, far: 2.6 };
/** Whoever is near is in for something: it comes to one side of him first and leaps over his head to the other one. */
const OVER = { comes: 80, from: 9, aside: 2.6, near: 1.3, above: 1.9, long: 62, speed: 6.5 };
/** It only leaps where it does not land on the sand. */
const WET = -0.2;

/** Whoever has dived in stays below for a moment. */
export const depthOf = ({ landed }: Swimmer): number => (landed < 20 ? -0.5 : 0.05);

function leapTogether({ joy, middle, side }: Lake, one: Swimmer, i: number): Swimmer | null {
  const late = TOGETHER.leaps + i * TOGETHER.later;
  if (joy < TOGETHER.gathers || joy > late) return null;
  const z = middle.z - 0.55 + i * 0.36;
  const here = stayInside({ x: middle.x + side * TOGETHER.aside, z });
  const there = stayInside({ x: middle.x - side * TOGETHER.aside, z });
  if (joy === late) return takeOff(one, there, TOGETHER.peak, TOGETHER.long);
  const looks = awayFrom(here, one) < 0.5 ? { looks: wayTo(here, there) } : {};
  return swimTo(one, here, { speed: TOGETHER.speed, turns: 0.2, y: depthOf(one), ...looks });
}

function hop(one: Swimmer, wait: number, him: Walker, heightAt: HeightAt): Swimmer | null {
  if (wait > OVER.comes) return null;
  const aside = one.x < him.x ? -OVER.aside : OVER.aside;
  const z = him.z - 0.2;
  const [from, to] = [
    { x: him.x + aside, z },
    { x: him.x - aside, z },
  ];
  const isWet = [from, to].every((at) => heightAt(at.x, at.z) < WET);
  const isOver = isWet && awayFrom(one, him) < OVER.from;
  if (wait > 1)
    return isOver ? swimTo(one, from, { speed: OVER.speed, turns: 0.16, y: 0.05 }) : null;
  if (isOver && awayFrom(from, one) < OVER.near)
    return takeOff(one, to, Math.max(0, him.y) + OVER.above, OVER.long);
  return takeOff(one, stayInside(ahead(one, one.way, HOPS.far)), HOPS.peak, HOPS.long);
}

/** What fish number `i` does for joy. Null: it swims as always. */
export function leapForJoy(
  lake: Lake,
  one: Swimmer,
  i: number,
  him: Walker,
  heightAt: HeightAt,
): Swimmer | null {
  const happy = leapTogether(lake, one, i);
  if (happy) return happy;
  const { isDone, joy, steps } = lake;
  if (!isDone || (joy > 0 && joy <= CALM)) return null;
  return hop(one, HOPS.every - ((steps + i * HOPS.later) % HOPS.every), him, heightAt);
}
