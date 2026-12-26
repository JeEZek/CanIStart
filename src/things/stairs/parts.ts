import type { Mesh } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import {
  BLUE,
  DARK_GREY,
  FIR,
  GREY,
  LIGHT_GREY,
  ORANGE,
  RED,
  WHITE,
} from '../../shared/colours.ts';
import { LONG, WIDE } from './touch.ts';
import { HALF } from './track.ts';

const ROOF = 2.75;
const DOOR_WIDE = 0.8;
const DOOR_HIGH = 1.15;

const PLATFORM = 0.6;
const TOP = 1.5;
const STEPS = 4;
const STEP = { long: (LONG - PLATFORM) / STEPS, high: 0.29 };

/** The height of the step `out` metres away from the wall. */
function treadAt(out: number): number {
  if (out < PLATFORM) return TOP;
  return TOP - (Math.floor((out - PLATFORM) / STEP.long) + 1) * STEP.high;
}

/** The house with the door to Z, the flowers and the white lines where the stairs belong. */
export function buildHouse(): Mesh {
  const blossoms = [0.35, 0.6, 0.85, 1.1, 1.35, 1.6].map((out, i): Block => {
    const aside = i % 2 ? 0.2 : -0.18;
    return { size: [0.14, 0.1, 0.14], at: [aside, 0.2, HALF + out], colour: i % 3 ? WHITE : RED };
  });
  return buildBlocks([
    { size: [HALF * 2, ROOF, HALF * 2], at: [0, 0, 0], colour: LIGHT_GREY },
    { size: [1.02, 1.32, 0.1], at: [0, TOP - 0.08, HALF], colour: DARK_GREY },
    { size: [DOOR_WIDE, DOOR_HIGH, 0.12], at: [0, TOP, HALF], colour: BLUE },
    { size: [0.8, 0.15, 1.65], at: [0, 0, HALF + 0.95], colour: GREY },
    { size: [0.68, 0.2, 1.53], at: [0, 0, HALF + 0.95], colour: FIR },
    ...blossoms,
    { size: [0.1, 0.02, LONG], at: [-0.88, 0, HALF + LONG / 2], colour: WHITE },
    { size: [0.1, 0.02, LONG], at: [0.88, 0, HALF + LONG / 2], colour: WHITE },
    { size: [1.86, 0.02, 0.1], at: [0, 0, HALF + LONG + 0.1], colour: WHITE },
  ]);
}

/** The stairs. Their top is at the zero point, they lead down along Z. */
export function buildStairs(): Mesh {
  const long = (LONG - PLATFORM) / STEPS;
  const steps = Array.from({ length: STEPS + 1 }, (_, i): readonly Block[] => {
    const deep = i === 0 ? PLATFORM : long;
    const out = i === 0 ? PLATFORM / 2 : PLATFORM + (i - 0.5) * long;
    const high = treadAt(out);
    return [
      { size: [WIDE - 0.1, high, deep], at: [0, 0, out], colour: ORANGE },
      { size: [WIDE - 0.14, 0.05, deep - 0.06], at: [0, high, out], colour: WHITE },
    ];
  });
  return buildBlocks(steps.flat());
}
