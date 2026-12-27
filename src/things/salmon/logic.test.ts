import { expect, test } from 'vitest';
import { STILL, type Walker } from '../../core/walk.ts';
import { LEAP_STEPS } from './leap.ts';
import { ENOUGH, FISH, finish, isRepaired, PARTY, type Shoal, start, step } from './logic.ts';

const at = (x: number, z: number, y = -0.26): Walker => ({ ...STILL, x, y, z });
const far = at(20, 20);

function wait(shoal: Shoal, steps: number, visitor = far): Shoal {
  let next = shoal;
  for (let i = 0; i < steps; i++) next = step(next, visitor);
  return next;
}
const alive = ({ fish }: Shoal) => fish.filter(({ isAlive }) => isAlive).length;

/** Runs after the nearest fillet at the speed of the visitor and says how long he needed. */
function chase(shoal: Shoal): { shoal: Shoal; steps: number } {
  let next = shoal;
  let [x, z, steps] = [-6, 0, 0];
  while (!isRepaired(next) && steps < 3000) {
    const away = ({ x: toX, z: toZ }: { x: number; z: number }) => Math.hypot(toX - x, toZ - z);
    const [goal] = next.fish
      .filter((fish) => !fish.isAlive && fish.leap === null)
      .sort((a, b) => away(a) - away(b));
    if (goal) {
      const part = Math.min(1, 5 / 60 / away(goal));
      x += (goal.x - x) * part;
      z += (goal.z - z) * part;
    }
    next = step(next, at(x, z));
    steps++;
  }
  return { shoal: next, steps };
}

test('broken: six fillets swim, and nothing changes while nobody is there', () => {
  const later = wait(start, 1000);
  expect(later.fish).toHaveLength(FISH);
  expect(alive(later)).toBe(0);
  expect(isRepaired(later)).toBe(false);
});

test('jumping over a fillet does not count', () => {
  const [first] = start.fish;
  const next = step(start, at(first?.x ?? 0, first?.z ?? 0, 0.6));
  expect(next.fish.every(({ leap }) => leap === null)).toBe(true);
});

test('being repaired: a touched fillet jumps and comes back alive, the others do not', () => {
  const [first] = start.fish;
  const touched = step(start, at(first?.x ?? 0, first?.z ?? 0));
  expect(touched.fish.filter(({ leap }) => leap !== null)).toHaveLength(1);
  const back = wait(touched, LEAP_STEPS);
  expect(alive(back)).toBe(1);
  expect(back.fish.every(({ leap }) => leap === null)).toBe(true);
  expect(isRepaired(back)).toBe(false);
});

test('nobody has to run after the last two, they want it too', () => {
  let shoal = start;
  for (let i = 0; i < ENOUGH; i++) {
    const next = shoal.fish.find(({ isAlive }) => !isAlive);
    shoal = wait(step(shoal, at(next?.x ?? 0, next?.z ?? 0)), LEAP_STEPS);
    expect(alive(shoal)).toBe(i + 1);
  }
  expect(alive(wait(shoal, LEAP_STEPS + 1))).toBe(FISH);
});

test('repaired: all are caught within twelve seconds, jump together and stay alive', () => {
  const { shoal, steps } = chase(start);
  expect(isRepaired(shoal)).toBe(true);
  expect(steps).toBeLessThan(12 * 60 + PARTY);
  expect(shoal.fish.every(({ leap }) => leap !== null)).toBe(true);
  const later = wait(shoal, 1000);
  expect(alive(later)).toBe(FISH);
  expect(isRepaired(later)).toBe(true);
});

test('finished: from every state all fillets jump and come back alive, twice is like once', () => {
  const [first] = start.fish;
  const touched = step(start, at(first?.x ?? 0, first?.z ?? 0));
  for (const shoal of [start, wait(touched, 10), wait(touched, LEAP_STEPS * 2)]) {
    const done = finish(shoal);
    expect(isRepaired(done)).toBe(true);
    expect(done.fish.every(({ isAlive, leap }) => isAlive || leap !== null)).toBe(true);
    expect(finish(done)).toBe(done);
    expect(alive(wait(done, LEAP_STEPS))).toBe(FISH);
    expect(isRepaired(wait(done, 1000))).toBe(true);
  }
});
