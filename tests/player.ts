import { shorten } from '../src/core/input.ts';
import { type Land, standAt, walk } from '../src/core/walk.ts';
import { EXTRAS_LOOKS, EXTRAS_ROOM, placeExtras } from '../src/scenes/extras.ts';
import { PLACES, placeThings, ROOM } from '../src/scenes/places.ts';
import type { Models } from '../src/shared/model.ts';
import { plantForest } from '../src/world/forest.ts';
import { heightAt, START } from '../src/world/map.ts';

/** One move is so many steps of the game, a tenth of a second. */
const STEPS = 6;
const PATIENCE = 400;
/** He runs back and forth, so far to both sides of the thing. */
const ASIDE = 3;
const TURNS_AFTER = 19;
const JUMPS_EVERY = 4;
/** From time to time he looks whether he still gets on. If not, he goes another way for a while. */
const LOOKS_EVERY = 6;
const GETS_ON = 1.5;
const DETOUR = 10;

const RIGHT = 'ArrowRight';
const LEFT = 'ArrowLeft';
const UP = 'ArrowUp';
const DOWN = 'ArrowDown';
/** The ways he tries when he is stuck, one after the other. */
const WAYS = [RIGHT, UP, LEFT, DOWN];

type Keys = readonly string[];

const wayTo = (right: number, near: number): Keys => [
  ...(Math.abs(right) < 0.25 ? [] : [right > 0 ? RIGHT : LEFT]),
  ...(Math.abs(near) < 0.25 ? [] : [near > 0 ? DOWN : UP]),
];

function wishFor(keys: Keys) {
  const right = Number(keys.includes(RIGHT)) - Number(keys.includes(LEFT));
  const ahead = Number(keys.includes(UP)) - Number(keys.includes(DOWN));
  return { ...shorten(right, ahead), jump: keys.includes('Space') };
}

/**
 * The keys of a visitor who repairs three things, move by move. He does not know how they work:
 * he runs back and forth at each of them and jumps until it is repaired.
 * He plays the same rules in his head, so he finds his way after the map has changed too.
 */
export function* play(models: Models): Generator<Keys> {
  // The signs are written on a canvas. Nobody reads them here.
  Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => null }) } });
  const things = placeThings(models);
  const forest = plantForest([...ROOM, ...EXTRAS_ROOM], EXTRAS_LOOKS);
  const land: Land = {
    heightAt,
    obstacles: [...forest.obstacles, ...things.obstacles, ...placeExtras(models).obstacles],
  };
  let visitor = standAt(START.x, START.z, land);

  const { hand, pizza, professor } = PLACES;
  const count = () => things.done.filter(Boolean).length;
  let detours = 0;
  for (const goal of [hand, pizza, professor]) {
    const repaired = count();
    let old = visitor;
    let side = -ASIDE;
    let movesThere = 0;
    let detourUntil = 0;
    for (let move = 1; count() === repaired; move++) {
      if (move > PATIENCE) throw new Error(`he cannot repair the thing at ${goal.x}, ${goal.z}`);
      const isThere = Math.hypot(goal.x - visitor.x, goal.z - visitor.z) < ASIDE + 2;
      if (isThere && ++movesThere % TURNS_AFTER === 0) side = -side;
      if (move % LOOKS_EVERY === 0) {
        const isStuck = Math.hypot(visitor.x - old.x, visitor.z - old.z) < GETS_ON;
        if (isStuck && !isThere && move > detourUntil) {
          detourUntil = move + DETOUR;
          detours++;
        }
        old = visitor;
      }
      const way = wayTo(goal.x + side - visitor.x, goal.z - visitor.z);
      const other = WAYS[detours % WAYS.length] ?? UP;
      const keys = [
        ...(move < detourUntil ? [other] : way),
        ...(move % JUMPS_EVERY === 0 ? ['Space'] : []),
      ];
      const wish = wishFor(keys);
      for (let step = 0; step < STEPS; step++) {
        visitor = walk(visitor, { ...wish, jump: wish.jump && step === 0 }, land);
        things.step(visitor);
      }
      yield keys;
    }
  }
}
