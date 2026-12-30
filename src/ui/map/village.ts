import { CRAYONS, INK } from './crayons.ts';
import { drawLine } from './ink.ts';
import type { Frame, Plan } from './plan.ts';

/** So wide is a road. */
const ROAD = 6;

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
