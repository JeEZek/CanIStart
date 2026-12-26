import type { Sketch } from '../ui/map.ts';
import { dice } from '../world/dice.ts';
import { HALF } from '../world/map.ts';
import { TRAIL_POINTS } from '../world/trail.ts';

interface Point {
  readonly x: number;
  readonly z: number;
}

/** So much free paper is left around the land. */
const PAPER = 2;
/** So many points has one side of the land. */
const ON_A_SIDE = 15;
/** He has no ruler, so every point is a little beside its place. */
const TREMBLE = 0.8;

/** Draws through these points without a ruler. */
function byHand(points: readonly Point[]): Point[] {
  const roll = dice(7);
  return points.map(({ x, z }) => ({
    x: x + (roll() - 0.5) * TREMBLE,
    z: z + (roll() - 0.5) * TREMBLE,
  }));
}

/** The four sides of the land, one after the other. */
const LAND = [0, 1, 2, 3].flatMap((side) =>
  Array.from({ length: ON_A_SIDE }, (_, i): Point => {
    const along = HALF * ((2 * i) / ON_A_SIDE - 1);
    const turn = (side * Math.PI) / 2;
    return {
      x: along * Math.cos(turn) + HALF * Math.sin(turn),
      z: along * Math.sin(turn) - HALF * Math.cos(turn),
    };
  }),
);

/** What Kirill has drawn on the back of his note. It follows the real world, also when the plan changes. */
export function sketchWorld(places: readonly Point[]): Sketch {
  return {
    reach: HALF + PAPER,
    land: byHand(LAND),
    trail: TRAIL_POINTS.filter((_, i) => i % 8 === 0),
    places,
  };
}
