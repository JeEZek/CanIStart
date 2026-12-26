import type { Mesh } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { BLUE, DARK_GREY, LIGHT_GREY, ORANGE, WHITE } from '../../shared/colours.ts';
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

/** The house with the door to Z. */
export const buildHouse = (): Mesh =>
  buildBlocks([
    { size: [HALF * 2, ROOF, HALF * 2], at: [0, 0, 0], colour: LIGHT_GREY },
    { size: [1.02, 1.32, 0.1], at: [0, TOP - 0.08, HALF], colour: DARK_GREY },
    { size: [DOOR_WIDE, DOOR_HIGH, 0.12], at: [0, TOP, HALF], colour: BLUE },
  ]);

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
