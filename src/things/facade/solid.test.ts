import { expect, test } from 'vitest';
import { move } from '../../core/climb.ts';
import { NO_WISH, type Wish } from '../../core/input.ts';
import { type Land, STILL, type Walker } from '../../core/walk.ts';
import { CHIMNEY, FOLDS, FULL, fromHouse, HALF, HOUSE, type Spot, TOP, toHouse } from './frame.ts';
import { type Facade, finish, start, step } from './logic.ts';
import { floorAt, isClosed, slopeAt, WHOLE } from './solid.ts';
import { UNTIL_WHOLE } from './walls.ts';

const SECOND = 60;

/** Somebody at the house, and the house itself. */
interface Scene {
  readonly him: Walker;
  readonly facade: Facade;
}
const landOf = (facade: Facade): Land => ({
  heightAt: (x, z) => Math.max(0, floorAt(facade, { x, z })),
  slopeAt: (x, z) => slopeAt(facade, { x, z }),
  obstacles: isClosed(facade) ? WHOLE : UNTIL_WHOLE,
});

function play(from: Scene, wants: (now: Scene, step: number) => Wish, steps: number): Scene {
  let now = from;
  for (let i = 0; i < steps; i++) {
    const him = move(now.him, wants(now, i), landOf(now.facade));
    now = { him, facade: step(now.facade, him, false) };
  }
  return now;
}

const AWAY: Walker = { ...STILL, x: 9, z: 9 };
const { facade: whole } = play({ him: AWAY, facade: finish(start) }, () => NO_WISH, 5 * SECOND);

const enter = (at: Spot, facade = whole): Scene => {
  const { x, z } = fromHouse(at);
  return { him: { ...STILL, x, y: Math.max(0, floorAt(facade, { x, z })), z }, facade };
};
/** He runs so far to the right of the front and so far behind it. */
function towards(x: number, deep: number, jump = false): Wish {
  const long = Math.hypot(x, deep);
  const to = fromHouse({ x: x / long, deep: deep / long });
  return { right: to.x - HOUSE.x, ahead: HOUSE.z - to.z, jump };
}
/** The four walls: where he starts, and the way straight against each of them. */
const WALLS = [
  { name: 'front', from: { x: 0.6, deep: -2.5 }, way: [0, 1] },
  { name: 'back', from: { x: 0.6, deep: FULL + 2.5 }, way: [0, -1] },
  { name: 'left', from: { x: -HALF - 2.5, deep: 2 }, way: [1, 0] },
  { name: 'right', from: { x: HALF + 2.5, deep: 2 }, way: [-1, 0] },
] as const;
/** How far he is outside of the walls. */
const outside = ({ him }: Scene): number => {
  const { x, deep } = toHouse(him);
  return Math.hypot(Math.max(0, Math.abs(x) - HALF), Math.max(0, -deep, deep - FULL));
};

test('running into the front sways it while it is folded, and nothing once it is whole', () => {
  const swayOf = (facade: Facade): number => {
    let now = enter({ x: 0.6, deep: -2.5 }, facade);
    let most = 0;
    for (let i = 0; i < 2 * SECOND; i++) {
      now = play(now, () => towards(0, 1), 1);
      most = Math.max(most, Math.abs(now.facade.lean.at));
    }
    return most;
  };
  expect(swayOf(start)).toBeGreaterThan(0.05);
  expect(swayOf(whole)).toBeLessThan(0.0001);
});

test.each(WALLS)('he comes close to the $name, but not into it', ({ from, way: [x, deep] }) => {
  const now = play(enter(from), () => towards(x, deep), 2 * SECOND);
  // So near is the middle of his body when he touches a wall.
  expect(Math.abs(outside(now) - 0.35)).toBeLessThan(0.05);
  expect(now.him.y).toBe(0);
});

test('without his hands nobody gets in or up, from no side', () => {
  for (let way = 0; way < Math.PI * 2; way += 0.2) {
    const [x, deep] = [Math.sin(way), Math.cos(way)];
    const from = { x: -x * 5, deep: FULL / 2 - deep * 5 };
    const now = play(enter(from), () => towards(x, deep), 3 * SECOND);
    expect(outside(now), `${way}`).toBeGreaterThan(0.3);
    expect(now.him.y).toBe(0);
  }
});

test.each([-1, 1])('he climbs up at the edge of the roof and stands on the ridge, %d', (side) => {
  const wants = ({ him }: Scene, i: number) => {
    const { x } = toHouse(him);
    return Math.abs(x) < 0.1 ? NO_WISH : towards(-x, 0, i === SECOND / 2);
  };
  const up = play(enter({ x: side * 4, deep: 1.2 }), wants, 4 * SECOND);
  expect(up.him.y).toBeGreaterThan(TOP - 0.15);
  expect(up.him.rise).toBe(0);
  const later = play(up, () => NO_WISH, SECOND);
  expect(later.him.y).toBeCloseTo(up.him.y, 3);
  expect(later.him.slides).toBeUndefined();
});

test.each(WALLS)('at the $name he only catches what he reaches', ({ from, way: [x, deep] }) => {
  for (let slant = -0.9; slant < 0.9; slant += 0.02) {
    const runs = towards(x + slant * deep, deep + slant * x);
    let now = enter(from);
    for (let i = 0; i < 2 * SECOND && !now.him.climb; i++)
      now = play(now, () => ({ ...runs, jump: i > 20 }), 1);
    const { climb } = now.him;
    if (climb) expect(climb.edge.y - climb.from.y, `${slant}`).toBeLessThan(1.1);
  }
});

test.each([-1, 1])('from the steep part he slides down to the ground, %d', (side) => {
  const slides = play(enter({ x: side, deep: 1.2 }), () => NO_WISH, SECOND / 4);
  expect(slides.him.slides).toBe(true);
  const down = play(slides, () => NO_WISH, 3 * SECOND);
  expect(down.him).toMatchObject({ y: 0, rise: 0 });
  expect(outside(down) * Math.sign(toHouse(down.him).x * side)).toBeGreaterThan(0.3);
});

test('from the ridge he jumps on the chimney and stands there', () => {
  const wants = ({ him }: Scene, i: number) =>
    toHouse(him).x > CHIMNEY.x / 3 ? NO_WISH : towards(1, 0, i === 0);
  const up = play(enter({ x: 0, deep: -CHIMNEY.z }), wants, 2 * SECOND);
  expect(up.him).toMatchObject({ y: 3.98, rise: 0 });
});

test('whoever is inside when it closes walks out on the ground, and then it is closed for him too', () => {
  for (const { way } of WALLS.slice(1))
    for (const deep of [0.8, 2.2, 3.9]) {
      let now = enter({ x: 1.4, deep }, finish(start));
      let highest = 0;
      for (let i = 0; i < 3 * SECOND; i++) {
        const waits = i < SECOND || outside(now) > 1;
        now = play(now, () => (waits ? NO_WISH : towards(-way[0], -way[1])), 1);
        highest = Math.max(highest, now.him.y);
      }
      expect(outside(now), `${way} from ${deep}`).toBeGreaterThan(0.9);
      expect(now.facade).toMatchObject({ folds: FOLDS, isCaught: false });
      expect(highest).toBe(0);
      expect(outside(play(now, () => towards(way[0], way[1]), 2 * SECOND))).toBeGreaterThan(0.3);
    }
});
