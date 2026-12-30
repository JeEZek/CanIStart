import { expect, test, vi } from 'vitest';
import { readModels } from '../../tests/models.ts';
import { NO_WISH, shorten, type Wish } from '../core/input.ts';
import { type Land, standAt } from '../core/walk.ts';
import { plantForest } from '../world/forest.ts';
import { heightAt } from '../world/map.ts';
import { EXTRAS_LOOKS, EXTRAS_ROOM, placeExtras } from './extras.ts';
import { canGrab, createGrabbing } from './grabbing.ts';
import { PLACES, placeThings, ROOM } from './places.ts';

/** Boards draw their words on a canvas. Here nobody reads them. */
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });

const SECOND = 60;
/** From here he comes, in degrees around the house, 0 is towards the camera. Behind it he would first have to find his way. */
const SIDES = [-120, -90, -60, -30, 0, 30, 60, 90, 120];
const AWAY = 6;
/** The middle of the blanket, seen from the house. */
const PICNIC = { x: 3.9, z: 1.05 };
/** Half of his shoulders. He may touch a wall, but not run through it. */
const SHOULDERS = 0.15;

const { stairs } = PLACES;
const at = Object.values(PLACES).indexOf(stairs);
/** Whatever is farther away from the stairs than this stands in nobody's way there. */
const NEAR = 12;
const others = [
  ...plantForest([...ROOM, ...EXTRAS_ROOM], EXTRAS_LOOKS).obstacles,
  ...placeExtras(await readModels()).obstacles,
].filter(({ x, z }) => Math.hypot(x - stairs.x, z - stairs.z) < NEAR);

/** Everything as in the game: the ground, the trees and whatever else stands there. He comes, presses and never lets go. */
async function visit(degrees: number, grabs: 'near' | 'far', stays = 0) {
  const side = (degrees * Math.PI) / 180;
  const things = placeThings(await readModels());
  const thing = things.all[at]?.thing;
  if (!thing) throw new Error('There are no stairs.');
  const obstacles = [...others, ...things.obstacles];
  const land: Land = {
    heightAt: (x, z) => Math.max(heightAt(x, z), things.floorAt(x, z)),
    obstacles,
  };
  const hands = createGrabbing(things.all);
  let him = standAt(stairs.x + Math.sin(side) * AWAY, stairs.z + Math.cos(side) * AWAY, land);
  let nearest = Number.POSITIVE_INFINITY;
  let floats = 0;
  let farthest = 0;
  let since = 0;
  for (let i = 0; i < 20 * SECOND && since <= stays * SECOND; i++) {
    const { act } = things;
    if (thing.isRepaired && !act) since++;
    const home = shorten(stairs.x - him.x, him.z - stairs.z);
    const presses = grabs === 'far' || act !== null || canGrab(hands, him) || thing.isRepaired;
    const wish: Wish = presses ? { ...NO_WISH, grabs } : { ...home, jump: false };
    const before = him;
    if (act) hands.letGo();
    him = act ? act.walker : hands.step(him, wish, land);
    things.step(him, hands.held, wish);
    farthest = Math.max(farthest, Math.hypot(him.x - before.x, him.z - before.z));
    if (act?.deed !== 'pushes' || thing.isRepaired) continue;
    floats = Math.max(floats, Math.abs(him.y - land.heightAt(him.x, him.z)));
    for (const { x, z, radius } of obstacles)
      nearest = Math.min(nearest, Math.hypot(him.x - x, him.z - z) - radius);
  }
  const fromPicnic = Math.hypot(him.x - stairs.x - PICNIC.x, him.z - stairs.z - PICNIC.z);
  return { isRepaired: thing.isRepaired, nearest, floats, farthest, fromPicnic };
}

test.each(SIDES)(
  'whoever comes to the stairs and holds space gets to the picnic, from %d degrees',
  async (degrees) => {
    const { isRepaired, nearest, floats, farthest, fromPicnic } = await visit(degrees, 'near');
    expect(isRepaired).toBe(true);
    expect(fromPicnic).toBeLessThan(1);
    // While he comes and pushes he runs through nothing, and his feet stay on the ground. Only out of the flowers
    // he comes down softly.
    expect(nearest).toBeGreaterThan(SHOULDERS);
    expect(floats).toBeLessThan(0.15);
    // Nothing puts him from one place to another in one step.
    expect(farthest).toBeLessThan(0.15);
  },
);

test('whoever goes on pressing with the mouse stays at the picnic and does not run to the next thing', async () => {
  const { isRepaired, fromPicnic } = await visit(0, 'far', 4);
  expect(isRepaired).toBe(true);
  expect(fromPicnic).toBeLessThan(1);
});
