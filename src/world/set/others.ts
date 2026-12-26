import { type Mesh, Quaternion, Vector3 } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { FIR, GRASS, GREY, LEAVES, LIGHT_GREY, WHITE } from '../../shared/colours.ts';
import { dice } from '../dice.ts';
import { FLOOR } from '../map.ts';
import { BLUE_SKY, DARK_EARTH, PURPLE, WOOD } from './colours.ts';
import { type Crooked, type Crowd, createCrowd } from './crowd.ts';

const COUNT = 99;
/** They stand in rows that nobody has checked. One row is in front of ours, so far away that it hides nothing. */
const ROWS = { wide: 86, deep: 82, columns: 6, back: 9, front: 106 };
const HALF = 26;
const WALL = 13;
const BASE = 1.6;
/** The last one begins to jump at this part of the time. */
const JUMPS_WITHIN = 0.7;

/** One wall with two clouds on it, blue inside and raw wood outside. */
const wallAt = (side: -1 | 0 | 1): Block[] => {
  const place = (along: number, out: number, y: number): Block['at'] =>
    side === 0 ? [along, y, -HALF + out] : [side * (HALF - out), y, along];
  const size = (long: number, high: number, thick: number): Block['size'] =>
    side === 0 ? [long, high, thick] : [thick, high, long];
  const block = (
    long: number,
    high: number,
    along: number,
    out: number,
    y: number,
    colour: number,
  ) => ({
    size: size(long, high, 0.6),
    at: place(along, out, y),
    colour,
  });
  return [
    block(HALF * 2, WALL + 0.4, 0, -0.6, 0, WOOD),
    block(HALF * 2, WALL, 0, 0, 0, BLUE_SKY),
    block(9, 2, -9, 0.2, 7.5, WHITE),
    block(5, 1.6, -8, 0.2, 9.4, WHITE),
    block(7, 1.8, 11, 0.2, 5.5, WHITE),
    block(4, 1.4, 12, 0.2, 7.2, WHITE),
  ];
};

const TREES = [
  { x: -17, z: -15 },
  { x: -10, z: -19 },
  { x: 3, z: -17 },
  { x: 16, z: -16 },
  { x: 18, z: -4 },
  { x: -19, z: 3 },
  { x: 14, z: 12 },
];

/** A small box of land with three painted walls, some trees and a house. */
function createSmallBox(): Mesh {
  return buildBlocks([
    { size: [HALF * 2, BASE, HALF * 2], at: [0, 0, 0], colour: DARK_EARTH },
    { size: [HALF * 2, 0.6, HALF * 2], at: [0, BASE, 0], colour: GRASS },
    ...wallAt(-1),
    ...wallAt(0),
    ...wallAt(1),
    { size: [8, 5, 7], at: [-5, BASE, -4], colour: LIGHT_GREY },
    { size: [6, 6, 7.6], at: [-5, BASE + 2.4, -4], colour: GREY, turn: [0, 0, Math.PI / 4] },
    ...TREES.map(
      ({ x, z }, i): Block => ({
        size: [4.4, 7, 4.4],
        at: [x, BASE, z],
        colour: i % 2 ? LEAVES : FIR,
        turn: [0, i, 0],
      }),
    ),
  ]);
}

const UP = new Vector3(0, 1, 0);
const AHEAD = new Vector3(0, 0, 1);
const around = (axis: Vector3, angle: number) => new Quaternion().setFromAxisAngle(axis, angle);

/** All places in the rows, the nearest first. */
function places(): Vector3[] {
  const all: Vector3[] = [];
  for (let row = -ROWS.back; row <= 1; row++)
    for (let column = -ROWS.columns; column <= ROWS.columns; column++) {
      // Nobody may hide ours, and to its right stands the billboard.
      const isTaken = row >= 0 && (column === 0 || (column === 1 && row === 0));
      const z = row > 0 ? ROWS.front : row * ROWS.deep;
      if (!isTaken) all.push(new Vector3(column * ROWS.wide, FLOOR, z));
    }
  return all.sort((a, b) => a.length() - b.length()).slice(0, COUNT);
}

/** One of them, wrong in its own way. */
function spoil(at: Vector3, roll: () => number): Omit<Crooked, 'start'> {
  at.x += (roll() - 0.5) * 22;
  at.z += (roll() - 0.5) * 16;
  const kind = roll();
  const size = new Vector3().setScalar(0.85 + roll() * 0.35);
  const turn = around(UP, (roll() - 0.5) * 0.7);
  if (kind < 0.16) {
    // On its head it stands on its own walls.
    at.y += WALL * size.y;
    turn.multiply(around(AHEAD, Math.PI + (roll() - 0.5) * 0.12));
  } else if (kind < 0.3) {
    // Only a wall, the rest is missing.
    size.z *= 0.04;
  } else if (kind < 0.42) {
    // It has fallen on its back.
    at.y += HALF * size.y;
    turn.multiply(around(new Vector3(1, 0, 0), Math.PI / 2 - 0.1));
  } else if (kind < 0.6) {
    at.y += 6;
    turn.multiply(around(AHEAD, (roll() < 0.5 ? -1 : 1) * (0.2 + roll() * 0.25)));
  }
  // Some have run out of blue.
  const tint = roll() < 0.12 ? { tint: PURPLE } : {};
  return { at, turn, size, ...tint };
}

/** The 99 others, and 99 more: there is no room any more, so they are put on top of the first ones. */
export function createOthers(): Crowd {
  const roll = dice(88);
  const start = (i: number) => (i / COUNT) * JUMPS_WITHIN;
  const first = places().map((at, i): Crooked => ({ ...spoil(at, roll), start: start(i) }));
  // Some of the first ones stand on another one too.
  for (const i of [3, 8, 14, 21, 33, 47, 60]) {
    const [below, above] = [first[i - 1], first[i]];
    if (!below || !above) continue;
    above.at.copy(below.at).y += (WALL + 1) * below.size.y;
  }
  const second = first.map((below, i): Crooked => {
    const at = below.at.clone();
    at.y = Math.max(at.y, FLOOR) + (WALL + 3) * 1.1;
    return { ...spoil(at, roll), start: 1 + start(i) };
  });
  return createCrowd(createSmallBox(), [...first, ...second]);
}
