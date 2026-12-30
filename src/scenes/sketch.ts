import type { Plan } from '../ui/map/index.ts';
import { dice } from '../world/dice.ts';
import { BAY, HALF, HILL, HOUSES, heightAt, LAKE, type Point } from '../world/map.ts';
import { ROADS } from '../world/roads.ts';
import { SQUARE_EDGE } from '../world/square.ts';
import { SHOP } from './extras.ts';
import { PLACES } from './places.ts';
import { TASKS } from './texts.ts';

/** So many points has the shore of the lake. */
const AROUND = 60;
/** Of so many points of any other line one is enough for his pen. */
const EVERY_POINT = 7;
/** He has no ruler, so every point is a little beside its place. */
const TREMBLE = 0.8;
/** So far from its middle lies the road on which the car drives around. */
const RING = 4.2;

/** Draws through these points without a ruler. */
function byHand(points: readonly Point[]): Point[] {
  const roll = dice(7);
  return points.map(({ x, z }) => ({
    x: x + (roll() - 0.5) * TREMBLE,
    z: z + (roll() - 0.5) * TREMBLE,
  }));
}

const WATER = { x: (LAKE.x + BAY.x) / 2, z: (LAKE.z + BAY.z) / 2 };
/** The shore, seen from the middle of the lake: in every direction it begins somewhere. */
const SHORE = Array.from({ length: AROUND }, (_, i): Point => {
  const angle = (i / AROUND) * Math.PI * 2;
  let at = WATER;
  for (let away = 0; heightAt(at.x, at.z) < 0; away += 0.25)
    at = { x: WATER.x + Math.cos(angle) * away, z: WATER.z + Math.sin(angle) * away };
  return at;
});

/** What Kirill has drawn on his map. It follows the real world, also when the plan changes. */
export const sketchWorld = (trees: Plan['trees']): Plan => ({
  half: HALF,
  lake: byHand(SHORE),
  square: byHand(SQUARE_EDGE.filter((_, i) => i % EVERY_POINT === 0)),
  roads: Object.values(ROADS).map(({ points }) =>
    points.filter((_, i) => i % EVERY_POINT === 0 || i === points.length - 1),
  ),
  ring: { x: PLACES.car.x, z: PLACES.car.z, radius: RING },
  shop: SHOP,
  lighthouse: HILL,
  houses: HOUSES,
  trees,
  tasks: Object.entries(PLACES).map(([name, { x, z }]) => ({
    x,
    z,
    name,
    text: TASKS[name as keyof typeof PLACES],
  })),
});
