/** How far a sheet of paper is folded to a plane. Its nose points along X. */
export interface Folds {
  /** From 0 to 1: the two corners at the nose lie on the middle line, and then the slanting edges once more. */
  readonly corners: number;
  readonly edges: number;
  /** In radians: both halves stand up, and the wings come down again. */
  readonly halves: number;
  readonly wings: number;
}

type Flat = readonly [x: number, y: number];
type Point = readonly [x: number, y: number, z: number];

/** One corner of a piece between the folds. */
interface Corner {
  /** Where it lies on the open sheet. */
  readonly sheet: Flat;
  /** Where it lies when everything before the next fold is done. */
  readonly now: Flat;
}
interface Piece {
  readonly corners: readonly Corner[];
  /** 1 above the middle line of the sheet and -1 below it. */
  readonly side: 1 | -1;
  readonly isCorner: boolean;
  readonly isEdge: boolean;
  readonly isWing: boolean;
}

/** A line through a point. What lies to its left is folded over. */
interface Line {
  readonly at: Flat;
  readonly along: Flat;
}

const leftOf = ({ at, along }: Line, [x, y]: Flat): number =>
  along[0] * (y - at[1]) - along[1] * (x - at[0]);

function mirror({ at, along }: Line, [x, y]: Flat): Flat {
  const on = (x - at[0]) * along[0] + (y - at[1]) * along[1];
  return [2 * (at[0] + along[0] * on) - x, 2 * (at[1] + along[1] * on) - y];
}

const mix = (from: Flat, to: Flat, part: number): Flat => [
  from[0] + (to[0] - from[0]) * part,
  from[1] + (to[1] - from[1]) * part,
];

/** Cuts a piece along a line: what stays and what is folded. */
function cut(corners: readonly Corner[], line: Line): readonly [Corner[], Corner[]] {
  const stays: Corner[] = [];
  const goes: Corner[] = [];
  corners.forEach((corner, i) => {
    const next = corners[(i + 1) % corners.length] ?? corner;
    const [here, there] = [leftOf(line, corner.now), leftOf(line, next.now)];
    if (here <= 1e-9) stays.push(corner);
    if (here >= -1e-9) goes.push(corner);
    if ((here > 1e-9 && there < -1e-9) || (here < -1e-9 && there > 1e-9)) {
      const part = here / (here - there);
      const between = {
        sheet: mix(corner.sheet, next.sheet, part),
        now: mix(corner.now, next.now, part),
      };
      stays.push(between);
      goes.push(between);
    }
  });
  return [stays, goes];
}

const EIGHTH = Math.PI / 4;
/** The body of the plane is so high, as a part of the height of the sheet. */
const BODY = 0.105;

/** The fold lines of one half. The upper half has its folded part to the left of the line that comes from the nose. */
function linesOf(side: 1 | -1, long: number) {
  const nose: Flat = [long / 2, 0];
  const slant = (angle: number): Line => {
    const along: Flat = [-Math.cos(angle), Math.sin(angle) * side];
    // The folded part has to be on the left, seen along the line.
    return side > 0 ? { at: nose, along: [-along[0], -along[1]] } : { at: nose, along };
  };
  return {
    corner: slant(EIGHTH),
    edge: slant(EIGHTH / 2),
    wing: { at: [0, BODY * side], along: [side, 0] } as Line,
  };
}

/** All pieces between the folds of a sheet that is `long` times as wide as it is high. */
export function creasePieces(long: number): Piece[] {
  return ([1, -1] as const).flatMap((side) => {
    const [low, high] = side > 0 ? [0, 0.5] : [-0.5, 0];
    const half: readonly Flat[] = [
      [-long / 2, low],
      [long / 2, low],
      [long / 2, high],
      [-long / 2, high],
    ];
    const { corner, edge, wing } = linesOf(side, long);
    const whole = half.map((sheet): Corner => ({ sheet, now: sheet }));
    const start = { side, isCorner: false, isEdge: false, isWing: false };
    let pieces: Piece[] = [{ ...start, corners: whole }];
    for (const [name, line] of [
      ['isCorner', corner],
      ['isEdge', edge],
      ['isWing', wing],
    ] as const)
      pieces = pieces.flatMap((piece) => {
        const [stays, goes] = cut(piece.corners, line);
        const folded = goes.map(({ sheet, now }) => ({
          sheet,
          now: name === 'isWing' ? now : mirror(line, now),
        }));
        return [
          { ...piece, corners: stays },
          { ...piece, [name]: true, corners: folded },
        ].filter(({ corners }) => corners.length > 2);
      });
    return pieces;
  });
}

/** Turns a point around a line in the plane of the sheet. */
function turn([x, y, z]: Point, { at, along }: Line, angle: number): Point {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const [right, up] = [x - at[0], y - at[1]];
  const on = right * along[0] + up * along[1];
  // To its left, in the plane.
  const left = along[0] * up - along[1] * right;
  const [leftNow, highNow] = [left * cos - z * sin, left * sin + z * cos];
  return [
    at[0] + along[0] * on - along[1] * leftNow,
    at[1] + along[1] * on + along[0] * leftNow,
    highNow,
  ];
}

const MIDDLE: Line = { at: [0, 0], along: [1, 0] };
/** Two layers of paper never lie in the same place. */
const THICK = 0.0035;

/** Where a point of a piece is now. Whoever unfolds it goes the way back: wings, edges, corners. */
export function foldPoint(sheet: Flat, piece: Piece, folds: Folds, long: number): Point {
  const { corner, edge, wing } = linesOf(piece.side, long);
  const layers = (piece.isCorner ? folds.corners : 0) + (piece.isEdge ? folds.edges : 0);
  let at: Point = [sheet[0], sheet[1], 0];
  if (piece.isCorner) at = turn(at, corner, Math.PI * folds.corners);
  if (piece.isEdge) at = turn(at, edge, Math.PI * folds.edges);
  at = [at[0], at[1], at[2] + layers * THICK];
  if (piece.isWing) at = turn(at, wing, -folds.wings);
  return turn(at, MIDDLE, folds.halves * piece.side);
}
