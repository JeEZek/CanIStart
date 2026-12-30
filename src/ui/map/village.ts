import { CRAYONS, INK } from './crayons.ts';
import { drawLine } from './ink.ts';
import type { Frame, Plan, Spot } from './plan.ts';

/** So wide is a road, and so large are a tree and a house. */
const ROAD = 6;
const TREE = 18;
const HOUSE = 19;
/** Around everything there is so much room, measured from its middle. */
const ROOM = {
  task: 28.5,
  houseAtTask: 23,
  house: HOUSE * 0.75,
  shop: HOUSE,
  lighthouse: HOUSE * 1.1,
  road: ROAD / 2 + TREE * 0.42,
  tree: TREE * 0.62,
};
/** The trees stand inside of the line around the land. */
const EDGE = { side: 5, top: 7, bottom: 3 };

interface Tree {
  readonly spot: Spot;
  readonly isFir: boolean;
  readonly size: number;
}

const away = ([x, y]: Spot, [ox, oy]: Spot) => Math.hypot(x - ox, y - oy);

/** The houses that do not lie under something that has to be checked. */
export const findHomes = ({ houses, tasks }: Plan, at: Frame): readonly Spot[] =>
  houses.map(at).filter((home) => tasks.every((task) => away(home, at(task)) > ROOM.houseAtTask));

/** Only some of the trees of the world: where there is room, and nothing is hidden. */
export function findTrees(plan: Plan, at: Frame): readonly Tree[] {
  const { half, tasks, roads, lighthouse, shop } = plan;
  const [left, top] = at({ x: -half, z: -half });
  const [right, bottom] = at({ x: half, z: half });
  const busy: readonly (readonly [Spot, number])[] = [
    ...tasks.map((task) => [at(task), ROOM.task] as const),
    ...findHomes(plan, at).map((home) => [home, ROOM.house] as const),
    [at(lighthouse), ROOM.lighthouse],
    [at(shop), ROOM.shop],
    ...roads.flat().map((point) => [at(point), ROOM.road] as const),
  ];
  const trees: Tree[] = [];
  plan.trees.forEach((one, i) => {
    const spot = at(one);
    const [x, y] = spot;
    const isInside = x > left + EDGE.side && x < right - EDGE.side;
    if (!isInside || y <= top + EDGE.top || y >= bottom - EDGE.bottom) return;
    if (busy.some(([other, room]) => away(spot, other) < room)) return;
    if (trees.some((other) => away(spot, other.spot) < ROOM.tree)) return;
    trees.push({ spot, isFir: one.isFir ?? true, size: TREE * (0.85 + ((i * 7) % 5) * 0.08) });
  });
  return trees;
}

/** The land with its roads, its square and its lake. */
export function drawVillage(plan: Plan, at: Frame): string {
  const { half, ring } = plan;
  const roads = plan.roads.map((points) => drawLine(points.map(at)));
  const square = drawLine(plan.square.map(at), true);
  const lake = drawLine(plan.lake.map(at), true);
  const [left, top] = at({ x: -half, z: -half });
  const [right, bottom] = at({ x: half, z: half });
  const land = `M${left} ${top}H${right}V${bottom}H${left}Z`;
  const [ringX, ringY] = at(ring);
  const rx = at({ x: ring.x + ring.radius, z: ring.z })[0] - ringX;
  const ry = at({ x: ring.x, z: ring.z + ring.radius })[1] - ringY;
  const circuit = (colour: string, width: number) =>
    `<ellipse cx="${ringX}" cy="${ringY}" rx="${rx}" ry="${ry}" stroke="${colour}" stroke-width="${width}"/>`;
  const strokes = (colour: string, width: number) =>
    `<g fill="none" stroke="${colour}" stroke-width="${width}">${roads.map((d) => `<path d="${d}"/>`).join('')}</g>`;
  return (
    `<g filter="url(#crayon)"><path d="${land}" fill="url(#c-meadow)" opacity=".95"/></g>` +
    // The roads and the square are one: first all their edges, then all of their sand.
    `<g filter="url(#wobble)">${strokes(INK, ROAD + 1.9)}<path d="${square}" fill="${INK}" stroke="${INK}" stroke-width="1.9"/>` +
    `${strokes(CRAYONS.cream, ROAD)}<path d="${square}" fill="${CRAYONS.cream}"/></g>` +
    `<g filter="url(#wobble)" fill="none">${circuit(INK, ROAD * 1.3 + 1.9)}${circuit(CRAYONS.grey, ROAD * 1.3)}</g>` +
    `<g filter="url(#wobble)"><path d="${lake}" fill="${CRAYONS.cream}" stroke="${CRAYONS.cream}" stroke-width="${ROAD * 0.7}"/></g>` +
    `<g filter="url(#crayon)"><path d="${lake}" fill="url(#c-blue)"/><path d="${lake}" fill="${CRAYONS.blue}" opacity=".5"/></g>` +
    `<g filter="url(#wobble)" fill="none" stroke="${INK}"><path d="${lake}" stroke-width="1.1"/><path d="${land}" stroke-width="1.5"/></g>`
  );
}
