import { shorten, type Wish } from '../src/core/input.ts';
import { type Land, standAt, type Walker } from '../src/core/walk.ts';
import { EXTRAS_LOOKS, EXTRAS_ROOM, placeExtras } from '../src/scenes/extras.ts';
import { canGrab, createGrabbing, type Grabbing } from '../src/scenes/grabbing.ts';
import { PLACES, placeThings, ROOM } from '../src/scenes/places.ts';
import type { Models } from '../src/shared/model.ts';
import { plantForest } from '../src/world/forest.ts';
import { heightAt, START } from '../src/world/map.ts';
import { roofAt, slopeAt } from '../src/world/roofs.ts';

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
const SPACE = 'Space';
/** Less than this part of the way to one side is not worth a key. */
const SLANTED = 0.38;
/** The ways he tries when he is stuck, one after the other. */
const WAYS = [RIGHT, UP, LEFT, DOWN];

type Keys = readonly string[];

const wayTo = (right: number, near: number): Keys => [
  ...(Math.abs(right) < 0.25 ? [] : [right > 0 ? RIGHT : LEFT]),
  ...(Math.abs(near) < 0.25 ? [] : [near > 0 ? DOWN : UP]),
];

/** Holds it and runs away from where it is fastened, in one of the eight directions that the keys know. */
function pullAt({ held, grip }: Grabbing, { x, z }: Walker): Keys {
  if (!held || !grip) return [SPACE];
  const [right, near] = [x - grip.root.x, z - grip.root.z];
  const straight = Math.hypot(right, near) * SLANTED;
  return [
    SPACE,
    ...wayTo(Math.abs(right) < straight ? 0 : right, Math.abs(near) < straight ? 0 : near),
  ];
}

function wishFor(keys: Keys): Wish {
  const right = Number(keys.includes(RIGHT)) - Number(keys.includes(LEFT));
  const ahead = Number(keys.includes(UP)) - Number(keys.includes(DOWN));
  const wish = { ...shorten(right, ahead), jump: false };
  return keys.includes(SPACE) ? { ...wish, grabs: 'near' } : wish;
}

/**
 * The keys of a visitor who repairs three things, move by move. He does not know how they work:
 * what is orange he holds and pulls, everywhere else he runs back and forth and jumps until it is repaired.
 * He plays the same rules in his head, so he finds his way after the map has changed too.
 */
export function* play(models: Models): Generator<Keys> {
  // The signs are written on a canvas. Nobody reads them here.
  Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => null }) } });
  const things = placeThings(models);
  const forest = plantForest([...ROOM, ...EXTRAS_ROOM], EXTRAS_LOOKS);
  const extras = placeExtras(models);
  const land: Land = {
    heightAt: (x, z) => Math.max(heightAt(x, z), roofAt(x, z)),
    slopeAt,
    get obstacles() {
      return [...forest.obstacles, ...things.obstacles, ...extras.obstacles];
    },
  };
  let visitor = standAt(START.x, START.z, land);
  const grabbing = createGrabbing(things.all);
  let before: Keys = [];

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
      const running = [
        ...(move < detourUntil ? [other] : way),
        ...(move % JUMPS_EVERY === 0 ? [SPACE] : []),
      ];
      const pulls = grabbing.held !== null || canGrab(grabbing, visitor);
      const next = pulls ? pullAt(grabbing, visitor) : running;
      // While a thing takes him along he goes on with what he has begun.
      const keys = things.act ? before : next;
      const wish = wishFor(keys);
      const jumps = keys.includes(SPACE) && !before.includes(SPACE);
      for (let step = 0; step < STEPS; step++) {
        const { act } = things;
        if (act) grabbing.letGo();
        const now = { ...wish, jump: jumps && step === 0 };
        visitor = act ? act.walker : grabbing.step(visitor, now, land);
        things.step(visitor, grabbing.held, now);
      }
      before = keys;
      yield keys;
    }
  }
}
