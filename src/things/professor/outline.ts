/** A point of the board: so far across from its middle, and so far up from its lower edge. */
export interface Mark {
  readonly across: number;
  readonly up: number;
}

/** The edge of the board in the model, against the clock. */
const OUTLINE: readonly (readonly [across: number, up: number])[] = [
  [-1.29, 0.73],
  [-1.14, 0.37],
  [-1.12, 0],
  [1.12, 0],
  [0.98, 1.18],
  [1.05, 1.24],
  [1.27, 1.2],
  [1.6, 1.6],
  [1.69, 1.98],
  [1.61, 2.56],
  [1.64, 2.83],
  [1.46, 3.05],
  [1.39, 3.32],
  [1.2, 3.35],
  [0.95, 2.27],
  [0.75, 2.07],
  [0.48, 2.06],
  [0.57, 2.21],
  [0.7, 2.27],
  [0.77, 2.51],
  [0.62, 2.92],
  [0.9, 3.05],
  [0.92, 3.21],
  [0.84, 3.27],
  [0.05, 3.47],
  [-0.98, 3.15],
  [-0.97, 3.01],
  [-0.74, 2.87],
  [-0.79, 2.27],
  [-0.43, 2.08],
  [-1.16, 1.32],
];

/** The round hole for a head. In front a paper face hides it. */
export const FACE = { across: 0, up: 2.55, radius: 0.42 };

/** How far a point is inside of the outline. Outside it is less than 0. */
export function inside({ across, up }: Mark): number {
  let least = Number.POSITIVE_INFINITY;
  let isIn = false;
  let [fromX, fromY] = OUTLINE.at(-1) ?? [0, 0];
  for (const [toX, toY] of OUTLINE) {
    const wayX = toX - fromX;
    const wayY = toY - fromY;
    const part = ((across - fromX) * wayX + (up - fromY) * wayY) / (wayX ** 2 + wayY ** 2);
    const near = Math.min(1, Math.max(0, part));
    least = Math.min(least, Math.hypot(across - fromX - wayX * near, up - fromY - wayY * near));
    if (fromY > up !== toY > up && across < fromX + (wayX * (up - fromY)) / wayY) isIn = !isIn;
    [fromX, fromY] = [toX, toY];
  }
  return isIn ? least : -least;
}

/** Something on the outline, and the way that leads away from the board there, 1 long. */
interface Post extends Mark {
  readonly outX: number;
  readonly outY: number;
}

/** So many points evenly along the outline. `shift` moves each of them a little, as a part of the way to the next one. */
export function walkAround(count: number, shift: (i: number) => number): Post[] {
  const ways = OUTLINE.map(([x, y], i) => {
    const [toX, toY] = OUTLINE[(i + 1) % OUTLINE.length] ?? [x, y];
    return { x, y, wayX: toX - x, wayY: toY - y, long: Math.hypot(toX - x, toY - y) };
  });
  const whole = ways.reduce((sum, { long }) => sum + long, 0);
  const places = Array.from({ length: count }, (_, i) => ((i + shift(i)) / count) * whole);
  let end = 0;
  return ways.flatMap(({ x, y, wayX, wayY, long }) => {
    const start = end;
    end += long;
    const here = places.filter((far) => far >= start && far < end);
    return here.map((far) => {
      const part = (far - start) / long;
      return {
        across: x + wayX * part,
        up: y + wayY * part,
        outX: wayY / long,
        outY: -wayX / long,
      };
    });
  });
}
