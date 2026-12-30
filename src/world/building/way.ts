import type { Point } from '../map.ts';

/** A place on the way of the arrow, and when it is there. */
interface Stop extends Point {
  readonly y: number;
  readonly at: number;
}

/** So far apart are two stops while it runs. */
const STEP = 1.2;
/** A hop is made of so many stops. It needs this part of the time, and then it rests. */
const HOP = { stops: 8, part: 0.7 };

const farFrom = (one: Point, other: Point) => Math.hypot(other.x - one.x, other.z - one.z);

export interface Way {
  /** From here it goes on. */
  readonly end: Point;
  /** Goes through these points in this time, always equally fast. */
  run(points: readonly Point[], from: number, to: number): void;
  /** Goes from one point to the next and stops at each of them for a moment. */
  hop(points: readonly (Point & { readonly y?: number })[], from: number, to: number): void;
  /** Where it is at this time. */
  placeAt(now: number): Stop;
  /** When it comes nearest to a place in this part of its way. */
  passesAt(x: number, z: number, from: number, to: number): number;
}

/** The way of somebody who draws the world: where he is at every moment. */
export function createWay(start: Point): Way {
  const stops: Stop[] = [{ ...start, y: 0, at: 0 }];
  const last = () => stops.at(-1) ?? { ...start, y: 0, at: 0 };
  return {
    get end() {
      return last();
    },
    run(points, from, to) {
      const dense = points.flatMap((point, i) => {
        const before = points[i - 1];
        if (!before) return [point];
        const count = Math.max(1, Math.ceil(farFrom(before, point) / STEP));
        return Array.from({ length: count }, (_, k) => ({
          x: before.x + ((point.x - before.x) * (k + 1)) / count,
          z: before.z + ((point.z - before.z) * (k + 1)) / count,
        }));
      });
      const each = (to - from) / Math.max(1, dense.length - 1);
      stops.push(...dense.map(({ x, z }, i) => ({ x, y: 0, z, at: from + each * i })));
    },
    hop(points, from, to) {
      const each = (to - from) / points.length;
      points.forEach(({ x, y = 0, z }, i) => {
        const before = last();
        const begins = Math.max(before.at, from + each * i);
        for (let k = 1; k <= HOP.stops; k++) {
          const part = k / HOP.stops;
          const eased = 1 - (1 - part) ** 2;
          stops.push({
            x: before.x + (x - before.x) * eased,
            y: before.y + (y - before.y) * eased,
            z: before.z + (z - before.z) * eased,
            at: begins + each * HOP.part * part,
          });
        }
        stops.push({ x, y, z, at: from + each * (i + 1) });
      });
    },
    placeAt(now) {
      const i = stops.findIndex(({ at }) => at >= now);
      const next = stops[i];
      const before = stops[i - 1];
      if (!next || !before) return next ?? last();
      const part = (now - before.at) / (next.at - before.at);
      return {
        x: before.x + (next.x - before.x) * part,
        y: before.y + (next.y - before.y) * part,
        z: before.z + (next.z - before.z) * part,
        at: now,
      };
    },
    passesAt(x, z, from, to) {
      let best = Number.POSITIVE_INFINITY;
      let when = to;
      for (const stop of stops) {
        const away = farFrom(stop, { x, z });
        if (stop.at < from || stop.at > to || away >= best) continue;
        best = away;
        when = stop.at;
      }
      return when;
    },
  };
}

/** Always to the nearest one that is left. */
export function visitAll(from: Point, all: readonly Point[]): Point[] {
  const [next] = all.toSorted((one, other) => farFrom(one, from) - farFrom(other, from));
  return next
    ? [
        next,
        ...visitAll(
          next,
          all.filter((one) => one !== next),
        ),
      ]
    : [];
}
