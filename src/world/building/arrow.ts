import { BAY, HALF, HILL, HOUSES, LAKE, type Point, SQUARE, WALL_TOP } from '../map.ts';
import { ROADS } from '../roads.ts';
import { clock, SPANS } from './clock.ts';
import { createWay, visitAll } from './way.ts';

/** Here the arrow takes the ground like a blanket, pulls it up so high and lets go. */
export const PULLS = { x: 9, z: 2, high: 19, from: 2.42, lets: 2.8 };
/** Up and down over the whole land with a brush that plants trees. The turns at the ends need this part of the time. */
const PASSES = { along: [-41, -25, -8, 9, 26, 42], reach: 41, turns: 0.12 };
/** After the last house and the last sign it still needs a moment to its next tool. */
const LEAVES = 0.12;
export const HOUSES_AT: readonly Point[] = [...HOUSES, HILL];
/** Where it stamps the broken things and the jokes. What is missing here comes when the arrow is nearest to it. */
export const THINGS_AT: readonly Point[] = [
  { x: -6.8, z: 27.8 },
  { x: 22, z: 23.4 },
  { x: -13, z: 5.4 },
  LAKE,
  SQUARE,
  { x: -19.4, z: -11.4 },
  { x: 5.4, z: -20.6 },
  { x: 22.4, z: -20.4 },
  BAY,
  { x: 34.8, z: 2.7 },
  { x: -8.4, z: -4.8 },
  { x: 36.6, z: 13 },
  { x: 11.2, z: -31 },
  { x: 0.4, z: -41.6 },
  { x: -27.6, z: 10 },
  { x: -37, z: -3.4 },
  { x: -34.6, z: -21.4 },
  { x: -26, z: -27 },
  { x: -37.8, z: -36 },
  { x: 1.1, z: 37.6 },
];

/** The way of the arrow of the robot through the scene, layer by layer. */
const way = createWay({ x: -HALF, z: -HALF });

function drawLand(): void {
  way.run([way.end, { x: HALF, z: HALF }], ...SPANS.outline);
  way.hop([PULLS], SPANS.ground[0], PULLS.from);
  const held = { ...PULLS, y: PULLS.high };
  way.hop([held, held], PULLS.from, PULLS.lets);
  const [from, to] = SPANS.roads;
  way.hop([{ x: -0.6, z: HALF - 1 }], PULLS.lets, from);
  const { toSquare, toForest } = ROADS;
  way.run([way.end, ...toSquare.points, SQUARE, ...toForest.points], from, to - 0.05);
  const [comes, pressed] = SPANS.lake;
  const middle = { x: (LAKE.x + BAY.x) / 2, z: (LAKE.z + BAY.z) / 2 };
  way.hop([middle], to - 0.05, comes + 0.12);
  way.hop([middle], comes + 0.12, pressed);
}

function plantTrees(): void {
  const [begins, ends] = SPANS.trees;
  const { along, reach, turns } = PASSES;
  const each = (ends - begins) / along.length;
  along.forEach((x, i) => {
    const from = begins + each * i;
    const near = { x, z: i % 2 ? -reach : reach };
    way.run([way.end, near], from, from + each * turns);
    way.run([near, { x, z: -near.z }], from + each * turns, from + each);
  });
}

function pullSky(): void {
  const [begins, ends] = SPANS.sky;
  const each = (ends - begins) / 3;
  const feet = [
    { x: -HALF, z: 0 },
    { x: 0, z: -HALF },
    { x: HALF, z: 0 },
  ];
  feet.forEach((foot, i) => {
    way.hop([foot, { ...foot, y: WALL_TOP }], begins + each * i, begins + each * (i + 1));
  });
}

drawLand();
plantTrees();
way.hop(visitAll(way.end, HOUSES_AT), SPANS.houses[0], SPANS.houses[1] - LEAVES);
way.hop(visitAll(way.end, THINGS_AT), SPANS.things[0], SPANS.things[1] - LEAVES);
pullSky();

/** Where the arrow is while it works in the scene. */
export const arrowAt = (now = clock.value) => way.placeAt(now);

/** When it comes to this place with the trees, the houses or the things. */
export function reaches(layer: 'trees' | 'houses' | 'things', { x, z }: Point): number {
  const [from, to] = SPANS[layer];
  return way.passesAt(x, z, from, to);
}
