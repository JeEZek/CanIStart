import { expect, test } from 'vitest';
import { STILL, type Walker } from '../../core/walk.ts';
import { FISH, isRepaired, LEAP_STEPS, type Shoal, start, step } from './logic.ts';

const at = (x: number, z: number, y = -0.26): Walker => ({ ...STILL, x, y, z });
const far = at(20, 20);

function wait(shoal: Shoal, steps: number, visitor = far): Shoal {
  let next = shoal;
  for (let i = 0; i < steps; i++) next = step(next, visitor);
  return next;
}
const alive = ({ fish }: Shoal) => fish.filter(({ isAlive }) => isAlive).length;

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

test('repaired: all of them are alive, and it stays so', () => {
  let shoal = start;
  for (let i = 0; i < FISH; i++) {
    expect(isRepaired(shoal)).toBe(false);
    const next = shoal.fish.find(({ isAlive }) => !isAlive);
    shoal = wait(step(shoal, at(next?.x ?? 0, next?.z ?? 0)), LEAP_STEPS);
    expect(alive(shoal)).toBe(i + 1);
  }
  expect(isRepaired(shoal)).toBe(true);
  expect(isRepaired(wait(shoal, 1000))).toBe(true);
});
