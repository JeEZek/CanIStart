import { expect, test } from 'vitest';
import { goUnder, leap } from './dive.ts';
import { awayFrom } from './pool.ts';
import { start } from './state.ts';
import { type Swimmer, takeOff } from './swimmer.ts';

const AT = { x: 2, z: -1 };
const TO = { x: 4.7, z: -1 };

/** Every step of a slice that somebody has thrown, until a fish is back in the water. */
function fall(): Swimmer[] {
  const all = start.fish.slice(0, 1).map((slice) => ({
    ...takeOff({ ...slice, x: 0, y: 0.7, z: 0 }, AT, 3.1, 46, 0.45),
    dive: { at: AT, to: TO, age: -46 },
  })) as Swimmer[];
  for (let one = all[0]; one; ) {
    if (one.dive) one = goUnder(one, one.dive);
    else one = one.flight ? leap(one, one.flight) : undefined;
    if (one) all.push(one);
  }
  return all;
}

test('a slice comes down upright, and a fish leaps out of the same water', () => {
  const all = fall();
  const touches = all.find(({ dive }) => dive?.age === 0);
  expect(Math.abs(Math.sin(touches?.tilt ?? 0))).toBeCloseTo(1);
  const wakes = all.findIndex(({ isAlive }) => isAlive);
  // Nobody sees the change, because both of them are under the water.
  for (const one of all.slice(wakes - 1, wakes + 1)) {
    expect(one.y).toBeLessThan(-0.3);
    expect(awayFrom(one, AT)).toBeLessThan(0.3);
  }
  const fish = all.slice(wakes);
  expect(Math.max(...fish.map(({ y }) => y))).toBeGreaterThan(3);
  expect(fish.at(-1)).toMatchObject({ x: TO.x, landed: 0 });
});
