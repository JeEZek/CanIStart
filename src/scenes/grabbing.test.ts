import { describe, expect, test } from 'vitest';
import { readModels } from '../../tests/models.ts';
import { NO_WISH, shorten, type Wish } from '../core/input.ts';
import { type Land, STILL, standAt, type Walker } from '../core/walk.ts';
import type { Thing } from '../things/contract.ts';
import { plantForest } from '../world/forest.ts';
import { heightAt, type Spot } from '../world/map.ts';
import { EXTRAS_LOOKS, EXTRAS_ROOM, placeExtras } from './extras.ts';
import { canGrab, createGrabbing, type Grabbing } from './grabbing.ts';
import { PLACES, placeThings, ROOM } from './places.ts';
import { toThing } from './placing.ts';

type Things = ReturnType<typeof placeThings>;

const SECOND = 60;
/** Nobody needs longer to repair one thing. */
const LONGEST = 20 * SECOND;
/** Today a repair takes 7 to 13 seconds. So long somebody else only runs against it, from all sides together. */
const RUNS = 14 * SECOND;
const SIDES = 8;
const JUMPS_EVERY = 40;
/** They begin a few steps away, so far from the middle of the thing. */
const AWAY = 6;
/** More than three centimeters beside his hands is not in his hands. */
const BESIDE = 0.03;

// The signs are written on a canvas. Nobody reads them here.
Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => null }) } });

/** Everything that stands on the land and is not broken. */
const others = [
  ...plantForest([...ROOM, ...EXTRAS_ROOM], EXTRAS_LOOKS).obstacles,
  ...placeExtras(await readModels()).obstacles,
];

const names = Object.keys(PLACES);
/** Nobody pulls at two of them. He pushes the stairs and swings on the fire bell, `stairs.test.ts` and `alarm.test.ts` do that. */
const pulled = names.filter((name) => name !== 'stairs' && name !== 'alarm');

/** A new village for every test: as at the beginning everything is broken, so his hands have to choose the right part. */
async function build(name: string) {
  // A thing takes its model apart, so every village needs new ones.
  const things = placeThings(await readModels());
  const one = things.all[names.indexOf(name)];
  if (!one) throw new Error(`there is no ${name}`);
  return { ...one, things };
}

/** Somebody with empty hands on one side of a thing, 0 is towards the camera. He plays by the rules of the game. */
function enter(things: Things, { x, z }: Spot, side: number) {
  const land: Land = {
    heightAt: (right, near) => Math.max(heightAt(right, near), things.floorAt(right, near)),
    obstacles: [...others, ...things.obstacles],
  };
  const hands = createGrabbing(things.all);
  let walker = standAt(x + Math.sin(side) * AWAY, z + Math.cos(side) * AWAY, land);
  return {
    hands,
    get walker() {
      return walker;
    },
    step(wish: Wish): void {
      // Some things take him along for a while. Then his hands are empty.
      const { act } = things;
      if (act) hands.letGo();
      walker = act ? act.walker : hands.step(walker, wish, land);
      things.step(walker, hands.held, wish);
    },
  };
}

/** He goes there, holds space as soon as something orange is near, and runs away from where that is fastened. */
function pull(hands: Grabbing, walker: Walker, { x, z }: Spot): Wish {
  const { awayX, awayZ } = hands.grasp;
  if (hands.held) return { right: awayX, ahead: -awayZ, jump: false, grabs: 'near' };
  if (canGrab(hands, walker)) return { ...NO_WISH, grabs: 'near' };
  return { ...shorten(x - walker.x, walker.z - z), jump: false };
}

/** Beside some orange parts a hint says what space does. Whoever presses it there does not jump. */
const isTold = (hands: Grabbing, walker: Walker): boolean =>
  hands.grip?.hint !== undefined && canGrab(hands, walker);

test.each(pulled)(
  '%s: whoever takes the orange part and runs away with it repairs it',
  async (name) => {
    const { thing, spot, things } = await build(name);
    const game = enter(things, spot, 0);
    let aside = Number.POSITIVE_INFINITY;
    let wish = NO_WISH;
    for (let i = 0; i < LONGEST && !thing.isRepaired; i++) {
      // While the thing takes him along he goes on with what he has begun.
      if (!things.act) wish = pull(game.hands, game.walker, spot);
      game.step(wish);
      const { held, grip } = game.hands;
      if (held === thing && grip) aside = toThing(game.walker, grip.at).x;
    }
    expect(thing.isRepaired).toBe(true);
    // A thing that hears wrongly where he looks can be repaired too, but one sees that he holds nothing.
    expect(Math.abs(aside)).toBeLessThan(BESIDE);
  },
);

test.each(names)(
  '%s: whoever only runs and jumps against it repairs nothing and never gets into its obstacles',
  async (name) => {
    const { thing, spot, height, things } = await build(name);
    let nearest = Number.POSITIVE_INFINITY;
    for (let part = 0; part < SIDES; part++) {
      const side = (part / SIDES) * Math.PI * 2;
      const game = enter(things, spot, side);
      for (let i = 0; i < RUNS / SIDES; i++) {
        game.step({
          right: -Math.sin(side),
          ahead: Math.cos(side),
          jump: i % JUMPS_EVERY === 0 && !isTold(game.hands, game.walker),
        });
        const { x, z } = toThing(spot, game.walker);
        // He may stand on what is low.
        for (const { top = Number.POSITIVE_INFINITY, ...one } of thing.obstacles)
          if (game.walker.y < height + top)
            nearest = Math.min(nearest, Math.hypot(x - one.x, z - one.z) - one.radius);
      }
    }
    expect(thing.isRepaired).toBe(false);
    expect(nearest).toBeGreaterThan(0);
  },
);

test('whoever still presses when something has taken him along does not run on to the next thing', async () => {
  const { thing, spot, things } = await build('hand');
  const { hands, step } = enter(things, spot, 0);
  const presses: Wish = { ...NO_WISH, grabs: 'far' };
  step(presses);
  expect(hands.grip).not.toBeNull();
  thing.finish();
  hands.letGo();
  step(presses);
  expect(hands.grip).toBeNull();
  step(NO_WISH);
  step(presses);
  expect(hands.grip).not.toBeNull();
});

test.each(['hand', 'salmon'])('%s: one long press repairs only this thing', async (name) => {
  const { spot, things } = await build(name);
  const game = enter(things, spot, 0);
  // First the slices of salmon have to notice him.
  game.step(NO_WISH);
  // He pulls down all the time. The next broken things are only a few meters away.
  for (let i = 0; i < 3 * LONGEST; i++) game.step({ ...NO_WISH, ahead: -1, grabs: 'far' });
  expect(names.filter((_, i) => things.done[i])).toEqual([name]);
});

describe('beside something orange that lies at a high wall', () => {
  const WALL: Land = { heightAt: (x) => (x > 0 ? 1.44 : 0), obstacles: [] };
  const at = { x: -0.5, y: 0.6, z: 0 };
  const thing = { grip: { at, root: at, free: 1, most: 3 } } as Thing;
  const RUNS_AT_IT: Wish = { ...NO_WISH, right: 1 };
  const HOLDS: Wish = { ...RUNS_AT_IT, grabs: 'near' };

  /** He falls along the wall and wants to get to it. */
  function fall(wish: Wish) {
    const hands = createGrabbing([{ thing, spot: { x: 0, z: 0, turn: 0 }, height: 0 }]);
    return { hands, him: hands.step({ ...STILL, x: -0.4, y: 1, rise: -1 }, wish, WALL) };
  }

  test('whoever holds it does not pull himself up, he falls down', () => {
    let { hands, him } = fall(HOLDS);
    for (let i = 0; i < SECOND; i++) {
      expect(him.climb).toBeUndefined();
      him = hands.step(him, HOLDS, WALL);
    }
    expect(hands.held).toBe(thing);
    expect(him.y).toBe(0);
  });

  test('whoever pulls himself up only takes it when he is up', () => {
    let { hands, him } = fall(RUNS_AT_IT);
    expect(him.climb).toBeDefined();
    while (him.climb) {
      expect(hands.held).toBeNull();
      him = hands.step(him, HOLDS, WALL);
    }
    expect(him.y).toBe(1.44);
    hands.step(him, HOLDS, WALL);
    expect(hands.held).toBe(thing);
  });
});
