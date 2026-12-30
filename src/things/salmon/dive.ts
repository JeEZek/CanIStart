import { type Flight, thrownAt } from './flight.ts';
import { clamp, steer, turnBetween } from './numbers.ts';
import { ahead, wayTo } from './pool.ts';
import { type Dive, type Swimmer, showing, takeOff } from './swimmer.ts';

/** In the air it makes one turn and a quarter, so that it comes down upright. */
const TURNS = Math.PI * 2.5;
/** After it has touched the water a slice sinks on so fast, in meters per step. */
const SINKS = 0.135;
/** So many steps later a fish comes out of the same water, from below. */
const COMES = { after: 8, y: -0.5, behind: 0.16, tilt: 1.4, peak: 3.3, long: 62 };

/** A slice in the air turns over like a wheel, with its nice side to the camera. */
function tumble(one: Swimmer, before: Flight): Swimmer {
  const flight = { ...before, age: before.age + 1 };
  const { x, y, z } = thrownAt(flight);
  const flies = wayTo(flight.from, flight.to);
  const isForward = Math.cos(one.way - flies) >= 0;
  const way = steer(one.way, isForward ? flies : flies + Math.PI, 0.2);
  const left = flight.long - flight.age;
  return {
    ...one,
    x,
    y,
    z,
    way,
    tilt: one.tilt + ((isForward ? -TURNS : TURNS) - one.tilt) / (left + 1),
    roll: steer(one.roll, showing(way, 1.25).roll, 0.2),
    swum: one.swum + 0.05,
    flight: left > 0 ? flight : null,
  };
}

/** The slice falls into the water, and out of the same splash the fish comes. Nobody sees the change. */
export function goUnder(one: Swimmer, { at, to, age: before }: Dive): Swimmer {
  const dive = { at, to, age: before + 1 };
  const fallen = one.flight ? tumble(one, one.flight) : one;
  if (dive.age < 0) return { ...fallen, dive };
  if (dive.age < COMES.after) return { ...fallen, ...at, y: fallen.y - SINKS, flight: null, dive };
  const way = wayTo(at, to);
  const { y, tilt, peak, long } = COMES;
  const from = { ...ahead(at, way, -COMES.behind), y, way, tilt, roll: 0 };
  return takeOff({ ...one, ...from, isAlive: true, dive: null }, to, peak, long);
}

/** One step of a fish in the air. It needs a moment until it lies there as it flies. */
export function leap(one: Swimmer, before: Flight): Swimmer {
  const flight = { ...before, age: before.age + 1 };
  const { steep, ...at } = thrownAt(flight);
  const isDown = flight.age === flight.long;
  return {
    ...one,
    ...at,
    way: one.way + clamp(turnBetween(one.way, wayTo(flight.from, flight.to)) / 2, -0.3, 0.3),
    tilt: one.tilt + clamp(turnBetween(one.tilt, steep), -0.24, 0.24),
    roll: Math.sin((flight.age / flight.long) * 9) * 0.25,
    swum: one.swum + 0.09,
    flight: isDown ? null : flight,
    landed: isDown ? 0 : one.landed + 1,
  };
}
