import type { Mesh } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import {
  BLUE,
  DARK_GREY,
  FIR,
  GREY,
  INK,
  LIGHT_GREY,
  ORANGE,
  RED,
  SKIN,
  STEEL,
  WHITE,
} from '../../shared/colours.ts';
import { RAIL, ROOF } from './floor.ts';
import { PLATFORM, STEPS, TOP, treadAt } from './friend.ts';
import { LONG, WIDE } from './touch.ts';
import { HALF } from './track.ts';

export const DOOR_WIDE = 0.8;
const DOOR_HIGH = 1.15;
/** The hole in the roof, in the coordinates of the house. */
export const HATCH = { aside: -0.3, out: -0.85 };
/** Below this there are only wheels, so the stairs roll over the flowers. */
const FLOOR = 0.3;
export const WHEEL = 0.2;
const FENCE_HIGH = 0.4;

/** The fence on the roof, above the blank wall and beside the door. There it leaves a gate. */
function buildFence(): readonly Block[] {
  const edge = HALF - 0.05;
  const bars = [0.18, FENCE_HIGH].flatMap((high): readonly Block[] => [
    { size: [0.06, 0.05, HALF * 2], at: [-edge, ROOF + high, 0], colour: STEEL },
    { size: [0.45, 0.05, 0.06], at: [-1.1, ROOF + high, edge], colour: STEEL },
    { size: [0.45, 0.05, 0.06], at: [1.1, ROOF + high, edge], colour: STEEL },
  ]);
  const posts = [
    ...[-1.3, -0.43, 0.43].map((z) => [-edge, z] as const),
    ...[-1.3, -0.9, 0.9, 1.3].map((x) => [x, edge] as const),
  ].map(([x, z]): Block => ({ size: [0.08, FENCE_HIGH, 0.08], at: [x, ROOF, z], colour: STEEL }));
  return [...bars, ...posts];
}

/** The house with the door to Z, the flowers and the white lines where the stairs belong. */
export function buildHouse(): Mesh {
  const rim = HALF + 0.03;
  const long = HALF * 2 + 0.22;
  const blossoms = [0.35, 0.6, 0.85, 1.1, 1.35, 1.6].map((out, i): Block => {
    const aside = i % 2 ? 0.2 : -0.18;
    return { size: [0.14, 0.1, 0.14], at: [aside, 0.2, HALF + out], colour: i % 3 ? WHITE : RED };
  });
  return buildBlocks([
    { size: [HALF * 2, ROOF, HALF * 2], at: [0, 0, 0], colour: LIGHT_GREY },
    { size: [long, 0.22, 0.16], at: [0, ROOF - 0.18, rim], colour: GREY },
    { size: [long, 0.22, 0.16], at: [0, ROOF - 0.18, -rim], colour: GREY },
    { size: [0.16, 0.22, long], at: [rim, ROOF - 0.18, 0], colour: GREY },
    { size: [0.16, 0.22, long], at: [-rim, ROOF - 0.18, 0], colour: GREY },
    { size: [0.7, 0.06, 0.7], at: [HATCH.aside, ROOF, HATCH.out], colour: INK },
    { size: [1.02, 1.32, 0.1], at: [0, TOP - 0.08, HALF], colour: DARK_GREY },
    { size: [DOOR_WIDE, DOOR_HIGH, 0.12], at: [0, TOP, HALF], colour: INK },
    { size: [0.8, 0.15, 1.65], at: [0, 0, HALF + 0.95], colour: GREY },
    { size: [0.68, 0.2, 1.53], at: [0, 0, HALF + 0.95], colour: FIR },
    ...blossoms,
    ...buildFence(),
    { size: [0.1, 0.02, LONG], at: [-0.88, 0, HALF + LONG / 2], colour: WHITE },
    { size: [0.1, 0.02, LONG], at: [0.88, 0, HALF + LONG / 2], colour: WHITE },
    { size: [1.86, 0.02, 0.1], at: [0, 0, HALF + LONG + 0.1], colour: WHITE },
  ]);
}

/** A blue door that hangs at its right side. */
export const buildDoor = (): Mesh =>
  buildBlocks([
    { size: [DOOR_WIDE, DOOR_HIGH, 0.08], at: [-DOOR_WIDE / 2, 0, 0], colour: BLUE },
    { size: [0.36, 0.3, 0.1], at: [-DOOR_WIDE / 2, 0.68, 0], colour: WHITE },
    { size: [0.1, 0.1, 0.2], at: [-DOOR_WIDE + 0.12, 0.45, 0], colour: WHITE },
  ]);

/** The stairs without wheels. Their top is at the zero point, they lead down along Z. */
export function buildStairs(): Mesh {
  const long = (LONG - PLATFORM) / STEPS;
  const steps = Array.from({ length: STEPS + 1 }, (_, i): readonly Block[] => {
    const deep = i === 0 ? PLATFORM : long;
    const out = i === 0 ? PLATFORM / 2 : PLATFORM + (i - 0.5) * long;
    const high = treadAt(out);
    return [
      { size: [WIDE - 0.1, high - FLOOR, deep], at: [0, FLOOR, out], colour: ORANGE },
      { size: [WIDE - 0.14, 0.05, deep - 0.06], at: [0, high, out], colour: WHITE },
    ];
  });
  const low = treadAt(LONG - 0.01);
  const slope = Math.atan2(TOP - low, LONG - PLATFORM);
  const rails = [-1, 1].flatMap((side): readonly Block[] => {
    const x = side * (WIDE / 2 - 0.05);
    const post = (out: number, high: number): Block => ({
      size: [0.08, RAIL, 0.08],
      at: [x, high, out],
      colour: ORANGE,
    });
    return [
      post(0.06, TOP),
      post(PLATFORM, TOP),
      post(LONG - 0.06, low),
      { size: [0.1, 0.09, PLATFORM], at: [x, TOP + RAIL, PLATFORM / 2], colour: ORANGE },
      {
        size: [0.1, 0.09, (LONG - PLATFORM) / Math.cos(slope)],
        at: [x, (TOP + low) / 2 + RAIL, (PLATFORM + LONG) / 2],
        colour: ORANGE,
        turn: [slope, 0, 0],
      },
    ];
  });
  return buildBlocks([...steps.flat(), ...rails]);
}

/** A wheel around its own middle. It rolls to the side of the stairs. */
export const buildWheel = (): Mesh =>
  buildBlocks([
    ...[0, 1, 2, 3].map(
      (i): Block => ({
        size: [WHEEL * 0.82, WHEEL * 2, 0.12],
        at: [0, -WHEEL, 0],
        colour: INK,
        turn: [0, 0, (i * Math.PI) / 4],
      }),
    ),
    { size: [0.09, WHEEL * 1.6, 0.14], at: [0, -WHEEL * 0.8, 0], colour: LIGHT_GREY },
  ]);

export const SHOULDER = 0.62;

/** The man looks along Z and is about as high as the visitor. */
export const buildMan = (): Mesh =>
  buildBlocks([
    { size: [0.13, 0.32, 0.16], at: [-0.1, 0, 0], colour: STEEL },
    { size: [0.13, 0.32, 0.16], at: [0.1, 0, 0], colour: STEEL },
    { size: [0.38, 0.36, 0.25], at: [0, 0.3, 0], colour: RED },
    { size: [0.36, 0.3, 0.34], at: [0, 0.67, 0], colour: SKIN },
    { size: [0.4, 0.1, 0.38], at: [0, 0.94, -0.01], colour: DARK_GREY },
    { size: [0.05, 0.07, 0.02], at: [-0.08, 0.8, 0.17], colour: INK },
    { size: [0.05, 0.07, 0.02], at: [0.08, 0.8, 0.17], colour: INK },
    { size: [0.16, 0.05, 0.02], at: [0, 0.71, 0.17], colour: INK },
  ]);

/** Both arms, stretched up from the shoulders. */
export const buildArms = (): Mesh =>
  buildBlocks(
    [-1, 1].flatMap((side): readonly Block[] => [
      { size: [0.12, 0.34, 0.12], at: [side * 0.29, 0, 0], colour: RED, turn: [0, 0, side * -0.3] },
      { size: [0.13, 0.13, 0.13], at: [side * 0.36, 0.33, 0], colour: SKIN },
    ]),
  );

export const buildPaper = (): Mesh =>
  buildBlocks([{ size: [0.16, 0.03, 0.12], at: [0, 0, 0], colour: WHITE }]);
