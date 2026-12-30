import type { Walker } from '../../core/walk.ts';
import { goUnder, leap } from './dive.ts';
import { depthOf, leapForJoy } from './joy.ts';
import { awayFrom, between, type HeightAt, onRound, type Spot, stayInside } from './pool.ts';
import { heldBy, type Lake } from './state.ts';
import { makeRoom, type Swimmer, showing, swimTo } from './swimmer.ts';
import { type Burst, burst } from './water.ts';

/** How far around they get in every step, and how fast they swim, in meters per second. */
const SLICE = { round: 0.0021, speed: 0.8, turns: 0.06 };
const ALIVE = { round: 0.0085, speed: 2.7 };
/** The nearest slice notices him from here, comes so near to him, and waits there. */
const CURIOUS = { from: 11, stays: 1.4, speed: 3.4, there: 0.35 };
/** All others get out of his way, if he does not fly over them. */
const SHY = { from: 1.5, speed: 4.4, turns: 0.3, under: 0.3 };
/** A slice still floats here. */
const SHALLOW = -0.12;

/** As near to this place as there is still water below a slice, seen from a safe place in the lake. */
function comeNear(wanted: Spot, heightAt: HeightAt): Spot {
  const safe = stayInside(wanted);
  for (let part = 1; part > 0; part -= 0.1) {
    const near = between(safe, wanted, part);
    if (heightAt(near.x, near.z) < SHALLOW) return near;
  }
  return safe;
}

/** It comes to him, also into the shallow water at the shore, stands up there and waves. */
function offer(one: Swimmer, steps: number, him: Walker, heightAt: HeightAt): Swimmer {
  const wanted = between(him, one, CURIOUS.stays / (awayFrom(one, him) || 1));
  const goal = comeNear(wanted, heightAt);
  const { speed, there } = CURIOUS;
  if (awayFrom(goal, one) >= there)
    return swimTo(one, goal, { speed, y: 0.1, ...showing(one.way, 0.3) });
  const waves = Math.sin(steps * 0.28);
  const leans = showing(one.way, 0.8 + 0.15 * waves);
  return swimTo(one, goal, { speed, looks: 0.35 * waves, y: 0.24, ...leans });
}

/** One step of number `i`, which nobody has in his hands. */
function live(lake: Lake, one: Swimmer, i: number, him: Walker, heightAt: HeightAt): Swimmer {
  if (one.dive) return goUnder(one, one.dive);
  if (one.flight) return leap(one, one.flight);
  const { target, steps } = lake;
  const next = { ...one, angle: one.angle + (one.isAlive ? ALIVE : SLICE).round };
  const happy = one.isAlive && leapForJoy(lake, next, i, him, heightAt);
  if (happy) return happy;
  const far = awayFrom(one, him) || 1;
  if (i === target && far < CURIOUS.from) return offer(next, steps, him, heightAt);
  if (far < SHY.from && him.y < SHY.under)
    return swimTo(next, stayInside(between(him, one, 1 + 1 / far)), SHY);
  const goal = onRound(next.angle, one.isAlive);
  if (one.isAlive) return swimTo(next, goal, { speed: ALIVE.speed, y: depthOf(one) });
  const rocks = {
    y: 0.03 * Math.sin(steps * 0.05 + i * 2),
    roll: 0.09 * Math.sin(steps * 0.04 + i),
  };
  return swimTo(next, goal, { speed: SLICE.speed, turns: SLICE.turns, ...rocks });
}

/** What one of them has just done to the water. */
function splashesOf(before: Swimmer, now: Swimmer): Burst[] {
  if (now.dive?.age === 0) return [burst('column', now.dive.at)];
  if (!before.isAlive || !before.flight === !now.flight) return [];
  return now.flight
    ? [burst('splash', now, 0.7), burst('ripple', now)]
    : [burst('splash', now, 0.8)];
}

/** One step of all those that nobody has in his hands. When the last one has become a fish, they are happy. */
export function swarm(lake: Lake, him: Walker, heightAt: HeightAt): Lake {
  const held = heldBy(lake);
  const moved = lake.fish.map((one, i) => (i === held ? one : live(lake, one, i, him, heightAt)));
  const fresh = moved.flatMap((one, i) => splashesOf(lake.fish[i] ?? one, one));
  const now = { ...lake, fish: makeRoom(moved, held), bursts: [...fresh, ...lake.bursts] };
  if (lake.joy > 0 || lake.isDone || !moved.every(({ isAlive }) => isAlive)) return now;
  const last = moved.find((_, i) => !lake.fish[i]?.isAlive);
  const middle = stayInside(him);
  const isLeft = (last?.flight?.to.x ?? 0) < middle.x;
  return { ...now, joy: 1, middle, side: isLeft ? -1 : 1 };
}
