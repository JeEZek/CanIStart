export interface Point {
  readonly x: number;
  readonly z: number;
}

const round = (value: number) => Math.round(value * 10) / 10;
const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
const at = ({ x, z }: Point) => `${round(x)} ${round(z)}`;

/** A soft line through many points like from a pen, as the path of an SVG. A closed one comes back to its beginning. */
export function drawLine(points: readonly Point[], isClosed = false): string {
  const [first, ...others] = points;
  const last = others.at(-1);
  if (!first || !last) return '';
  const start = isClosed ? middle(last, first) : first;
  const all = isClosed ? [first, ...others] : others;
  const curves = all.map((point, i) => {
    const next = all[i + 1] ?? (isClosed ? first : point);
    return `Q${at(point)} ${at(middle(point, next))}`;
  });
  return `M${at(start)}${curves.join('')}${isClosed ? 'Z' : `L${at(last)}`}`;
}
