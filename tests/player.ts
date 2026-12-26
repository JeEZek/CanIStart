import { shorten } from '../src/core/input.ts';
import { type Land, standAt, walk } from '../src/core/walk.ts';
import { placeThings, ROOM } from '../src/scenes/places.ts';
import { plantForest } from '../src/world/forest.ts';
import { heightAt, START } from '../src/world/map.ts';

/** One move is so many steps of the game, a tenth of a second. */
const STEPS = 6;
const PATIENCE = 400;
/** He runs back and forth, so far to both sides of the thing. */
const ASIDE = 3;
const TURNS_AFTER = 19;
const JUMPS_EVERY = 4;

const RIGHT = 'ArrowRight';
const LEFT = 'ArrowLeft';
const UP = 'ArrowUp';
const DOWN = 'ArrowDown';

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
 * The keys of a visitor who repairs everything, move by move. He does not know how it works:
 * he runs back and forth at every thing and jumps until it is repaired.
 * He plays the same rules in his head, so he finds his way after the map has changed too.
 */
export function* play(): Generator<Keys> {
  // The signs are written on a canvas. Nobody reads them here.
  Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => null }) } });
  const things = placeThings();
  const forest = plantForest(ROOM);
  const land: Land = { heightAt, obstacles: [...forest.obstacles, ...things.obstacles] };
  let visitor = standAt(START.x, START.z, land);

  for (const [i, goal] of ROOM.entries()) {
    let side = -ASIDE;
    let movesThere = 0;
    for (let move = 1; !things.done[i]; move++) {
      if (move > PATIENCE) throw new Error(`he cannot repair the thing at ${goal.x}, ${goal.z}`);
      const isThere = Math.hypot(goal.x - visitor.x, goal.z - visitor.z) < ASIDE + 2;
      if (isThere && ++movesThere % TURNS_AFTER === 0) side = -side;
      const keys = [
        ...wayTo(goal.x + side - visitor.x, goal.z - visitor.z),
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
