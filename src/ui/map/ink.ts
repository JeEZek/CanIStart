import type { Spot } from './plan.ts';

const round = (value: number) => Math.round(value * 10) / 10;
const middle = ([ax, ay]: Spot, [bx, by]: Spot): Spot => [(ax + bx) / 2, (ay + by) / 2];
const at = ([x, y]: Spot) => `${round(x)} ${round(y)}`;

/** A soft line through many spots like from a pen, as the path of an SVG. A closed one comes back to its beginning. */
export function drawLine(spots: readonly Spot[], isClosed = false): string {
  const [first, ...others] = spots;
  const last = others.at(-1);
  if (!first || !last) return '';
  const start = isClosed ? middle(last, first) : first;
  const all = isClosed ? [first, ...others] : others;
  const curves = all.map((spot, i) => {
    const next = all[i + 1] ?? (isClosed ? first : spot);
    return `Q${at(spot)} ${at(middle(spot, next))}`;
  });
  return `M${at(start)}${curves.join('')}${isClosed ? 'Z' : `L${at(last)}`}`;
}
