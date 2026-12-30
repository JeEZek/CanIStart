import { describe, expect, test } from 'vitest';
import { move } from './climb.ts';
import { NO_WISH, type Wish } from './input.ts';
import { STEP_SECONDS } from './steps.ts';
import { type Circle, JUMP_SPEED, type Land, standAt, type Walker } from './walk.ts';

const RIGHT: Wish = { ...NO_WISH, right: 1 };
const SECOND = 60;
/** On the ground behind a wall one can walk. */
const wall = (high: number, obstacles: readonly Circle[] = []): Land => ({
  heightAt: (x) => (x > 0 ? high : 0),
  obstacles,
});

/** What somebody wants in this step. */
type Play = (step: number) => Wish;
/** He runs against it, jumps and holds the arrow. */
const holds: Play = (step) => ({ ...RIGHT, jump: step === SECOND });

function play(land: Land, wants: Play, steps = 3 * SECOND, from = standAt(-1, 0, land)): Walker[] {
  let him = from;
  return Array.from({ length: steps }, (_, step) => {
    him = move(him, wants(step), land);
    return him;
  });
}
const lasts = (steps: readonly Walker[]) =>
  steps.filter(({ climb }) => climb).length * STEP_SECONDS;

describe('at an edge that only his hands reach', () => {
  test.each([1.25, 1.44, 1.7])('he pulls himself up %d m and runs on', (high) => {
    const steps = play(wall(high), holds);
    const isUp = steps.find((_, i) => steps[i - 1]?.climb && !steps[i]?.climb);
    expect(isUp?.y).toBe(high);
    expect(isUp?.speedX).toBeGreaterThan(2);
    expect(steps.at(-1)).toMatchObject({ y: high, rise: 0 });
    expect(lasts(steps)).toBeGreaterThan(0.6);
    expect(lasts(steps)).toBeLessThan(1);
  });

  test('he never gets to another place at once', () => {
    const steps = play(wall(1.44), holds).slice(SECOND);
    steps.slice(1).forEach((now, i) => {
      const before = steps[i] ?? now;
      expect(now.y - before.y).toBeLessThanOrEqual(JUMP_SPEED * STEP_SECONDS + 1e-9);
      expect(Math.hypot(now.x - before.x, now.z - before.z)).toBeLessThan(0.1);
      expect(Math.abs(now.turn - before.turn)).toBeLessThan(0.4);
    });
  });

  test('the jump alone does not bring him up', () => {
    const jumps: Play = (step) =>
      step < SECOND ? RIGHT : { ...NO_WISH, jump: step % SECOND === 0 };
    const steps = play(wall(1.44), jumps);
    expect(lasts(steps)).toBe(0);
    expect(Math.max(...steps.map(({ y }) => y))).toBeLessThan(1);
  });

  test('whoever lets go falls down, and then he can try it again', () => {
    const early = play(wall(1.44), holds, SECOND + 25);
    expect(early.at(-1)?.climb).toBeDefined();
    const fallen = play(wall(1.44), () => NO_WISH, SECOND, early.at(-1));
    expect(lasts(fallen)).toBe(0);
    expect(fallen.at(-1)).toMatchObject({ y: 0, rise: 0 });
    expect(play(wall(1.44), holds, 3 * SECOND, fallen.at(-1)).at(-1)?.y).toBe(1.44);
  });

  test.each([20, 30, 40])(
    'from a pedestal he comes off softly, %d steps after the jump',
    (after) => {
      const top = { x: 1, z: 0, radius: 1, top: 1.44, isFlat: true };
      const pedestal: Land = { heightAt: () => 0, obstacles: [top] };
      const hangs = play(pedestal, holds, SECOND + after).at(-1) as Walker;
      expect(hangs.climb).toBeDefined();
      const ways = play(pedestal, () => NO_WISH, SECOND, hangs).map(({ x }) => x);
      ways.reduce((before, x) => {
        expect(before - x).toBeLessThan(0.11);
        return x;
      }, hangs.x);
      expect(ways.at(-1)).toBeLessThan(-0.29);
    },
  );

  test.each([0.35, 0.5, 1])('he holds on, however softly a finger pulls him: %d', (far) => {
    for (const slant of [0, 0.6, 1.2]) {
      const pulls = { ...NO_WISH, right: far * Math.cos(slant), ahead: far * Math.sin(slant) };
      const steps = play(wall(1.44), (step) => ({ ...pulls, jump: step === SECOND }), 4 * SECOND);
      expect(steps.filter(({ climb }, i) => climb && !steps[i - 1]?.climb)).toHaveLength(1);
      expect(steps.at(-1)?.y).toBe(1.44);
    }
  });

  test('if something else moves him, he does not come back to it', () => {
    const steps = play(wall(1.44), holds, SECOND + 25);
    const hangs = steps.at(-1) as Walker;
    expect(hangs.climb).toBeDefined();
    const [next] = play(wall(1.44), () => RIGHT, 1, { ...hangs, x: -9, y: 0 });
    expect(next?.climb).toBeUndefined();
    expect(next?.x).toBeLessThan(-8.8);
  });
});

test.each([0.5, 0.9, 1.1])('%d m is low enough for his feet', (high) => {
  const steps = play(wall(high), holds);
  expect(steps.at(-1)?.y).toBe(high);
  expect(lasts(steps)).toBe(0);
});

test('nobody gets up 2 m', () => {
  expect(Math.max(...play(wall(2), holds).map(({ y }) => y))).toBeLessThan(1);
});

describe('he does not climb', () => {
  const never = (land: Land) => expect(lasts(play(land, holds))).toBe(0);

  test('over a rail, because there is no floor behind it', () => {
    never({ heightAt: (x) => (x > 0 && x < 0.2 ? 1.44 : 0), obstacles: [] });
  });

  test('over an edge with a railing', () => {
    const posts = Array.from({ length: 21 }, (_, i) => ({
      x: 0.2,
      z: (i - 10) * 0.2,
      radius: 0.05,
    }));
    never(wall(1.44, posts));
  });

  test('up to something round', () => {
    never({ heightAt: () => 0, obstacles: [{ x: 0.8, z: 0, radius: 0.8, top: 1.4 }] });
  });
});
