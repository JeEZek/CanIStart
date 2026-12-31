import { type Object3D, Raycaster, SkinnedMesh, Vector3 } from 'three/webgpu';
import { describe, expect, test, vi } from 'vitest';
import { readModels } from '../../tests/models.ts';
import { NO_WISH } from '../core/input.ts';
import { type Circle, STILL, standAt, walk } from '../core/walk.ts';
import { heightAt } from '../world/map.ts';
import { placeExtras } from './extras.ts';
import { PLACES, placeThings } from './places.ts';

/** In a bed he sinks in a little, and on a pizza he stands on its crust. Nowhere more than this. */
const SINKS = 0.15;
const SECOND = 60;
/** After a repair something still flies around, and the last one needs a while to come down. */
const CALMS_DOWN = 25 * SECOND;
const FAR = { ...STILL, z: 9 };
/** So many parts of its radius away from the middle of something flat. */
const AROUND = [
  [0, 0],
  [0.6, 0],
  [-0.6, 0],
  [0, 0.6],
  [0, -0.6],
  [0.6, 0.6],
  [0.6, -0.6],
  [-0.6, 0.6],
  [-0.6, -0.6],
] as const;

/** Boards draw their words on a canvas. Here nobody reads them. */
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });

const models = await readModels();
const things = placeThings(models);
const extras = placeExtras(models);
const whileBroken = things.obstacles;
for (const { thing } of things.all) {
  thing.finish();
  // Some parts, like the quilt of a fireman, move from one picture to the next.
  for (let i = 0; i < CALMS_DOWN; i++) {
    thing.step(FAR, false, NO_WISH);
    thing.draw(1);
  }
}

const flatOnes = (all: readonly Circle[]) => all.filter(({ isFlat }) => isFlat);

/** Lets him fall down on something and waits for a second. */
function dropOn({ x, z, top = 0 }: Circle, obstacles: readonly Circle[]) {
  const land = { heightAt, obstacles };
  let him = { ...standAt(x, z, land), y: top + 0.5 };
  for (let i = 0; i < SECOND; i++) him = walk(him, NO_WISH, land);
  return him;
}

/** How high the picture is in the middle of it and around that. Somebody else may stand on a part of it. */
const seeFromAbove = (view: Object3D, { x, z, radius }: Circle): readonly number[] =>
  AROUND.flatMap(([right, near]) => {
    const from = new Vector3(x + right * radius, 30, z + near * radius);
    const [first] = new Raycaster(from, new Vector3(0, -1, 0)).intersectObject(view);
    return first ? [first.point.y] : [];
  });

describe.each([
  ['the things once they are repaired', things],
  ['the jokes', extras],
] as const)('%s', (_, { view, obstacles }) => {
  view.updateMatrixWorld(true);
  // What has bones is somewhere else now than in its file.
  view.traverse((part) => {
    if (part instanceof SkinnedMesh) part.computeBoundingSphere();
  });

  test.each(flatOnes(obstacles))('at $x, $z one stands on what one sees there', (one) => {
    const { top = 0 } = one;
    const away = seeFromAbove(view, one).map((y) => Math.abs(y - top));
    expect(Math.min(...away)).toBeLessThan(SINKS);
    expect(dropOn(one, obstacles)).toMatchObject({ y: top, rise: 0 });
  });
});

test('stairs: the railing of the roof has no upper end until they stand at the door', () => {
  const { x, z, radius } = PLACES.stairs;
  // Nothing else there has an upper end that is so high.
  const railing = (all: readonly Circle[]) =>
    all.filter((one) => (one.top ?? 0) > 3 && Math.hypot(one.x - x, one.z - z) < radius);
  expect(railing(whileBroken)).toEqual([]);
  expect(railing(things.obstacles)).not.toEqual([]);
});

test.each(['pizza', 'professor'] as const)(
  '%s: before the repair he has no room up there',
  (name) => {
    const { x, z } = PLACES[name];
    const up = flatOnes(things.obstacles).filter((one) => Math.hypot(one.x - x, one.z - z) < 2);
    expect(up).not.toEqual([]);
    for (const one of up) expect(dropOn(one, whileBroken).y).toBeLessThan(one.top ?? 0);
  },
);
