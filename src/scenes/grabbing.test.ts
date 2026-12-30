import { expect, test } from 'vitest';
import { readModels } from '../../tests/models.ts';
import { NO_WISH, shorten, type Wish } from '../core/input.ts';
import { type Land, standAt, type Walker } from '../core/walk.ts';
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
      walker = hands.step(walker, wish, land);
      things.step(walker, hands.held);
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

test.each(names)(
  '%s: whoever takes the orange part and runs away with it repairs it',
  async (name) => {
    const { thing, spot, things } = await build(name);
    const game = enter(things, spot, 0);
    let aside = Number.POSITIVE_INFINITY;
    for (let i = 0; i < LONGEST && !thing.isRepaired; i++) {
      game.step(pull(game.hands, game.walker, spot));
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
          jump: i % JUMPS_EVERY === 0,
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

test('one long press repairs only the thing on which it began', async () => {
  const { spot, things } = await build('hand');
  const game = enter(things, spot, 0);
  // He pulls down all the time. The next broken things are only a few meters away.
  for (let i = 0; i < 3 * LONGEST; i++) game.step({ ...NO_WISH, ahead: -1, grabs: 'far' });
  expect(names.filter((_, i) => things.done[i])).toEqual(['hand']);
});
