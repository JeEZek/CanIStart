import { expect, test } from 'vitest';
import { creasePieces, foldPoint } from './origami.ts';

const LONG = 1.45;
const OPEN = { corners: 0, edges: 0, halves: 0, wings: 0 };
const PLANE = { corners: 1, edges: 1, halves: 1.3, wings: 1.3 };
const pieces = creasePieces(LONG);

const areaOf = (points: readonly (readonly number[])[]) =>
  Math.abs(
    points.reduce((sum, [x = 0, y = 0], i) => {
      const [nextX = 0, nextY = 0] = points[(i + 1) % points.length] ?? [];
      return sum + x * nextY - nextX * y;
    }, 0),
  ) / 2;

test('all pieces together are the whole sheet', () => {
  const all = pieces.reduce(
    (sum, { corners }) => sum + areaOf(corners.map(({ sheet }) => sheet)),
    0,
  );
  expect(all).toBeCloseTo(LONG);
});

test('an open sheet is flat', () => {
  for (const piece of pieces)
    for (const { sheet } of piece.corners) {
      const [x, y, z] = foldPoint(sheet, piece, OPEN, LONG);
      expect(x).toBeCloseTo(sheet[0]);
      expect(y).toBeCloseTo(sheet[1]);
      expect(z).toBeCloseTo(0);
    }
});

test('no piece gets longer or shorter while it is folded', () => {
  for (const folds of [
    PLANE,
    { ...PLANE, halves: 0, wings: 0, edges: 0.4 },
    { ...OPEN, corners: 0.3 },
  ])
    for (const piece of pieces)
      piece.corners.forEach(({ sheet }, i) => {
        const next = piece.corners[(i + 1) % piece.corners.length]?.sheet ?? sheet;
        const [one, other] = [sheet, next].map((at) => foldPoint(at, piece, folds, LONG));
        const long = Math.hypot(
          ...[0, 1, 2].map((axis) => (one?.[axis] ?? 0) - (other?.[axis] ?? 0)),
        );
        expect(long).toBeCloseTo(Math.hypot(sheet[0] - next[0], sheet[1] - next[1]), 2);
      });
});

test('a folded plane is slim, and its nose is a point', () => {
  const points = pieces.flatMap((piece) =>
    piece.corners.map(({ sheet }) => foldPoint(sheet, piece, PLANE, LONG)),
  );
  const noses = points.filter(([x]) => x > LONG / 2 - 0.01);
  expect(Math.max(...points.map(([, y]) => Math.abs(y)))).toBeLessThan(0.43);
  expect(Math.max(...noses.map(([, y]) => Math.abs(y)))).toBeLessThan(0.02);
});
