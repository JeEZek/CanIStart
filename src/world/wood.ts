import { smooth } from '../core/curves.ts';
import { HALF, SQUARE } from './map.ts';
import { createNoise } from './meadow/noise.ts';

/** The edge of every wood goes in and out, about once on so many meters. */
const crooked = createNoise(31, 64);
const CURVES = 8;
/** Along the walls there is a ring of trees. They hide where the painted sky meets the grass. */
const RING = { deep: 6, curves: 3.5, ends: 4 };
/** The real forest in the north west: its middle, how far it reaches, and which part of that its edge needs to end. */
const FOREST = { x: -31, z: -29, wide: 21, deep: 17.5, curves: 0.16, ends: 0.14 };
/** At the front there is only an open wood. */
const FRONT = { from: 25, thick: 0.17, ends: 8 };
/** In the meadows the trees stand in small groups, and very few of them alone. */
const GROUPS = { apart: 11, from: 0.36, ends: 0.2, thick: 0.6 };
const ALONE = 0.012;
/** Around the square nothing grows by itself. */
const VILLAGE = SQUARE.radius + 7;
/** Such a part of the trees are firs: many in the dark forest, few in the sunny meadows. */
const FIRS = { inForest: 0.78, inMeadow: 0.35 };

interface Wood {
  /** 0 is a meadow, and where it is 1 a tree stands wherever there is room for it. */
  readonly thick: number;
  readonly firs: number;
}

/** What kind of wood grows here. */
export function woodAt(x: number, z: number): Wood {
  const curve = crooked(x / CURVES, z / CURVES);
  const toWall = Math.min(HALF - Math.abs(x), HALF + z);
  const ring = smooth((RING.deep + RING.curves * curve - toWall) / RING.ends + 1);
  const { wide, deep, curves, ends } = FOREST;
  const fromForest = Math.hypot((x - FOREST.x) / wide, (z - FOREST.z) / deep) + curves * curve;
  const forest = smooth((1 - fromForest) / ends + 1);
  const front = FRONT.thick * smooth((z - FRONT.from) / FRONT.ends);
  const group = crooked(x / GROUPS.apart + 20, z / GROUPS.apart + 20);
  const groups = GROUPS.thick * smooth((group - GROUPS.from) / GROUPS.ends);
  const isVillage = Math.hypot(x - SQUARE.x, z - SQUARE.z) < VILLAGE;
  const dark = Math.max(ring, forest);
  return {
    thick: isVillage ? 0 : Math.max(dark, front, groups, ALONE),
    firs: FIRS.inMeadow + (FIRS.inForest - FIRS.inMeadow) * dark,
  };
}
