import { expect, test } from 'vitest';
import { EMPTY_HANDS, handle } from '../../core/grab.ts';
import { NO_WISH, type Wish } from '../../core/input.ts';
import { STILL, walk } from '../../core/walk.ts';
import { finish, gripOf, isRepaired, step } from './logic.ts';
import { type Lake, type Moment, start } from './state.ts';
import { actOf } from './throw.ts';

/** The ground of a lake that is about as long and as wide as the real one. Its shore rises slowly. */
const heightAt = (x: number, z: number): number =>
  Math.min(0.55, Math.max(-0.26, (Math.hypot(x - 3, z * 1.4 + 2) - 10.5) * 0.3));
const LAND = { heightAt, obstacles: [] };
const PRESS: Wish = { ...NO_WISH, jump: true, grabs: 'near' };

/** Somebody who plays with the hands and legs of the game. */
function enter(x: number, z: number, lake = start) {
  let grasp = EMPTY_HANDS;
  const one = {
    lake,
    him: { ...STILL, x, y: heightAt(x, z), z },
    /** The longest way that he has come in one step. */
    farthest: 0,
    step(wish = NO_WISH): void {
      const before = one.him;
      const act = actOf(one.lake);
      const handled = handle(grasp, before, wish, gripOf(one.lake));
      grasp = act ? EMPTY_HANDS : handled.grasp;
      const visitor = act ? act.walker : walk(handled.walker, handled.wish, LAND);
      const [right, up, near] = [visitor.x - before.x, visitor.y - before.y, visitor.z - before.z];
      one.farthest = Math.max(one.farthest, Math.hypot(right, up, near));
      one.him = visitor;
      one.lake = step(one.lake, { visitor, isHeld: grasp.isHolding, wish, heightAt });
    },
    wait: (steps: number): unknown => Array.from({ length: steps }, () => one.step()),
    /** He does it again and again until something has happened. Says how many steps that took. */
    until(isSo: (lake: Lake) => boolean, wish: (steps: number) => Wish = () => NO_WISH): number {
      for (let steps = 0; steps < 3600; steps++) {
        if (isSo(one.lake)) return steps;
        one.step(wish(steps));
      }
      throw new Error('it never happens');
    },
  };
  return one;
}
type Person = ReturnType<typeof enter>;

const alive = ({ fish }: Lake) => fish.filter(({ isAlive }) => isAlive).length;
const is = (moment: Moment) => (lake: Lake) => lake.him?.moment === moment;
const isFree = (lake: Lake) => lake.him === null;
const target = ({ lake }: Person) => lake.fish[lake.target] ?? STILL;
/** So many of them are in the air over his head. */
const above = ({ lake, him }: Person) =>
  lake.fish.filter(({ x, y, z }) => y > 1.5 && Math.hypot(x - him.x, z - him.z) < 2.5).length;

/** He runs to the slice that waves at him, and presses space from time to time as soon as it is near. */
const play = (person: Person) => (steps: number) => {
  const { x, z } = target(person);
  const [right, near] = [x - person.him.x, z - person.him.z];
  const far = Math.hypot(right, near);
  if (far > 2.5) return { right: right / far, ahead: -near / far, jump: false };
  return steps % 20 === 0 ? PRESS : NO_WISH;
};

/** He stands at the shore, and a slice has already come to him. */
function atTheShore(): Person {
  const person = enter(1, 6.6);
  person.wait(300);
  return person;
}

test('broken: slices swim in the lake, and nothing changes while nobody is there', () => {
  const person = enter(30, 30);
  person.wait(1500);
  expect(alive(person.lake)).toBe(0);
  expect(person.lake.bursts).toEqual([]);
  expect(isRepaired(person.lake)).toBe(false);
});

test('the nearest slice comes to him, stands up and waits, but he has to press', () => {
  const person = atTheShore();
  const { x, y, z } = target(person);
  expect(Math.hypot(x - 1, y - 0.2, z - 6.6)).toBeLessThan(2.2);
  expect(gripOf(person.lake)).toMatchObject({ root: { x, z }, hint: 'Throw!' });
  expect(alive(person.lake)).toBe(0);
});

test.each([
  [0.55, 0],
  [0.9, 1],
])('he does not change his mind until another slice is much nearer: %s', (part, wanted) => {
  const [one = STILL, other = STILL] = start.fish;
  const [x, z] = [one.x + (other.x - one.x) * part, one.z + (other.z - one.z) * part];
  const person = enter(x, z, { ...start, target: 0 });
  person.step();
  expect(person.lake.target).toBe(wanted);
});

test('being repaired: one press, it falls into the water, and out of the splash a fish leaps', () => {
  const person = atTheShore();
  person.step(PRESS);
  const { target: thrown } = person.lake;
  person.until(is('looks'));
  // It lies over his head.
  expect(person.lake.fish[thrown]?.y).toBeGreaterThan(person.him.y + 0.8);
  person.until(({ bursts }) => bursts.some(({ kind }) => kind === 'column'));
  const column = person.lake.bursts.find(({ kind }) => kind === 'column') ?? STILL;
  expect(heightAt(column.x, column.z)).toBeLessThan(-0.14);
  // The column still stands there when it becomes a fish.
  expect(person.until((lake) => alive(lake) === 1)).toBeLessThan(12);
  expect(person.until(isFree)).toBeLessThan(60);
  expect(isRepaired(person.lake)).toBe(false);
});

test.each([
  ['runs on', { ...NO_WISH, right: 1 }, isFree, 10],
  ['takes the next one', PRESS, is('dashes'), 60],
] as const)('he need not wait until it comes down: he %s', (_, wish, goesOn, soon) => {
  const person = atTheShore();
  person.step(PRESS);
  person.until(is('looks'));
  expect(person.until(goesOn, () => wish)).toBeLessThan(soon);
});

test('repaired: after the last one they leap over his head together', () => {
  const person = atTheShore();
  person.until((lake) => alive(lake) === start.fish.length, play(person));
  expect(person.until(isRepaired)).toBeGreaterThan(60);
  expect(above(person)).toBeGreaterThan(2);
  expect(gripOf(person.lake)).toBeNull();
  person.until(isFree);
  // Later one of them does it from time to time.
  person.wait(200);
  expect(above(person)).toBe(0);
  person.until(() => above(person) > 0);
});

test.each([
  ['the south', 1, 8.5],
  ['the west', -9, 0],
  ['the east', 11, 3],
])('from %s a person needs 6 to 12 seconds, and nothing pushes him', (_, x, z) => {
  const person = enter(x, z);
  const seconds = person.until(isRepaired, play(person)) / 60;
  expect(seconds).toBeGreaterThan(6);
  expect(seconds).toBeLessThan(12);
  // That is less than he falls in one step from a roof.
  expect(person.farthest).toBeLessThan(0.3);
});

test('the story takes him away in the middle, and the slice is still there', () => {
  const person = atTheShore();
  person.step(PRESS);
  person.until(is('scoops'));
  const { target: held } = person.lake;
  const far = { ...STILL, x: 20, z: 40 };
  const left = step(person.lake, { visitor: far, isHeld: false, wish: NO_WISH, heightAt });
  expect(isFree(left)).toBe(true);
  const later = enter(20, 40, left);
  later.wait(200);
  expect(later.lake.fish[held]?.y).toBeCloseTo(0, 0);
  expect(gripOf(later.lake)).not.toBeNull();
});

test('it splashes when he falls into the water, but not when he walks into it', () => {
  const splashes = ({ lake }: Person) => lake.bursts.filter(({ kind }) => kind === 'splash').length;
  const person = enter(-2, 9);
  const jump = { ...NO_WISH, ahead: 1, jump: true };
  while (person.him.y >= 0) person.step({ ...jump, jump: false });
  expect(splashes(person)).toBe(0);
  person.step(jump);
  while (person.him.rise !== 0) person.step();
  expect(splashes(person)).toBe(1);
});

test('finished: from every state all of them come back alive, twice is like once', () => {
  const thrown = atTheShore();
  thrown.step(PRESS);
  const states = [start];
  for (const moment of ['dashes', 'scoops', 'looks', 'ducks'] as const) {
    thrown.until(is(moment));
    states.push(thrown.lake);
  }
  for (const lake of states) {
    const done = finish(lake);
    expect(isRepaired(done)).toBe(true);
    expect(finish(done)).toBe(done);
    const person = enter(20, 20, done);
    expect(person.until(({ fish }) => fish.every(({ isAlive }) => isAlive))).toBeLessThan(90);
    person.wait(1000);
    expect(isRepaired(person.lake)).toBe(true);
  }
});
