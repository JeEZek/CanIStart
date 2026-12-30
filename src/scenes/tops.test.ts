import { type Object3D, Raycaster, SkinnedMesh, Vector3 } from 'three/webgpu';
import { expect, test, vi } from 'vitest';
import { readModels } from '../../tests/models.ts';
import { NO_WISH } from '../core/input.ts';
import { type Circle, standAt, walk } from '../core/walk.ts';
import { heightAt } from '../world/map.ts';
import { placeExtras } from './extras.ts';

/** He may sink in so far, nowhere more. */
const SINKS = 0.15;
const SECOND = 60;
/** So many parts of its radius away from the middle of something flat. */
const AROUND = [
  [0, 0],
  [0.6, 0],
  [-0.6, 0],
  [0, 0.6],
  [0, -0.6],
] as const;

/** Boards draw their words on a canvas. Here nobody reads them. */
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });

const { view, obstacles } = placeExtras(await readModels());
view.updateMatrixWorld(true);
// What has bones is somewhere else now than in its file.
view.traverse((part) => {
  if (part instanceof SkinnedMesh) part.computeBoundingSphere();
});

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

test.each(flatOnes(obstacles))('at $x, $z one stands on what one sees there', (one) => {
  const { top = 0 } = one;
  const away = seeFromAbove(view, one).map((y) => Math.abs(y - top));
  expect(Math.min(...away)).toBeLessThan(SINKS);
  expect(dropOn(one, obstacles)).toMatchObject({ y: top, rise: 0 });
});
