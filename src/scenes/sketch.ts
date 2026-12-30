import type { Circle } from '../core/walk.ts';
import type { Plan } from '../ui/map/index.ts';
import { dice } from '../world/dice.ts';
import { BAY, HALF, HILL, heightAt, LAKE } from '../world/map.ts';
import { fromRoads, ROADS } from '../world/roads.ts';
import { SQUARE_EDGE } from '../world/square.ts';
import { PLACES } from './places.ts';

interface Point {
  readonly x: number;
  readonly z: number;
}

/** So many points has the shore of the lake. */
const AROUND = 60;
/** He has no ruler, so every point is a little beside its place. */
const TREMBLE = 0.8;
/** Of so many trees he has drawn one, and only where there is room. */
const EVERY_TREE = 9;
const ROOM = { fromPlace: 8.5, fromRoad: 3.5, fromLake: 14, fromHill: 11, fromTree: 6 };
/** Of so many points of a line one is enough for his pen. */
const EVERY_POINT = 7;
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

const between = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

/** What Kirill has drawn on his map. It follows the real world, also when the plan changes. */
export function sketchWorld(places: readonly Point[], trees: readonly Circle[]): Plan {
  const hasRoom = (tree: Point, i: number, all: readonly Point[]) =>
    all.slice(0, i).every((other) => between(other, tree) > ROOM.fromTree) &&
    places.every((place) => between(place, tree) > ROOM.fromPlace) &&
    fromRoads(tree.x, tree.z) > ROOM.fromRoad &&
    between(WATER, tree) > ROOM.fromLake &&
    between(HILL, tree) > ROOM.fromHill;
  return {
    half: HALF,
    lake: byHand(SHORE),
    square: byHand(SQUARE_EDGE.filter((_, i) => i % EVERY_POINT === 0)),
    roads: Object.values(ROADS).map(({ points }) =>
      points.filter((_, i) => i % EVERY_POINT === 0 || i === points.length - 1),
    ),
    ring: { x: PLACES.car.x, z: PLACES.car.z, radius: RING },
    lighthouse: HILL,
    trees: trees.filter((_, i) => i % EVERY_TREE === 0).filter(hasRoom),
    places,
  };
}
