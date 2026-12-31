import type { Stage } from '../core/stage.ts';
import type { Land } from '../core/walk.ts';
import type { Assets } from '../world/assets.ts';
import { createDaylight } from '../world/daylight.ts';
import { plantForest } from '../world/forest.ts';
import { heightAt } from '../world/map.ts';
import { createMeadow } from '../world/meadow/index.ts';
import type { Sheet } from '../world/plane.ts';
import { roofAt, slopeAt } from '../world/roofs.ts';
import { createScenery } from '../world/scenery.ts';
import { createStageSet } from '../world/set/index.ts';
import { createVisitor } from '../world/visitor.ts';
import { createBeginning } from './beginning.ts';
import { EXTRAS_LOOKS, EXTRAS_ROOM, placeExtras } from './extras.ts';
import { createFinale } from './finale/index.ts';
import { createJoy } from './finale/joy.ts';
import { createHost } from './host.ts';
import { FLOORS, placeThings, ROOM } from './places.ts';

/** Puts everything on the stage that one ever sees. `noteSize` says how large the last note will be on the page. */
export function buildWorld(stage: Stage, assets: Assets, isCalm: boolean, noteSize: () => Sheet) {
  const { scene, renderer } = stage;
  const forest = plantForest([...ROOM, ...EXTRAS_ROOM], EXTRAS_LOOKS);
  const things = placeThings(assets.models);
  const extras = placeExtras(assets.models);
  const land: Land = {
    heightAt: (x, z) => Math.max(heightAt(x, z), things.floorAt(x, z), roofAt(x, z)),
    slopeAt: (x, z) => things.slopeAt(x, z) ?? slopeAt(x, z),
    get obstacles() {
      return [...forest.obstacles, ...things.obstacles, ...extras.obstacles];
    },
  };

  const set = createStageSet(scene, assets.sky);
  const meadow = createMeadow(forest.trees, FLOORS);
  const daylight = createDaylight(scene);
  const scenery = createScenery(forest.trees, renderer);
  const host = createHost(assets.robot, assets.models, isCalm);
  const visitor = createVisitor(assets.visitor);
  const joy = createJoy(assets.models, land, isCalm);
  const finale = createFinale(noteSize, isCalm);
  for (const { view } of [daylight, meadow, scenery, things, extras, host, visitor, joy, finale])
    scene.add(view);
  const placed = [...things.all, ...extras.all].map(({ spot }) => spot);
  const beginning = createBeginning(stage, forest.trees, placed);
  return {
    forest,
    things,
    extras,
    land,
    set,
    meadow,
    daylight,
    scenery,
    host,
    visitor,
    joy,
    finale,
    beginning,
  };
}
