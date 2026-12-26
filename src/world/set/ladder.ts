import type { Mesh } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { DARK_GREY } from '../../shared/colours.ts';
import { LADDER, PLAIN } from '../map.ts';
import { BLUE_SKY, DARK_WOOD, WOOD } from './colours.ts';

/** A ladder on four legs. Its steps look to the front, where the camera is. */
const STEPS = { high: 3.4, wide: 0.9, foot: 0.8, count: 5 };
const LEG = Math.hypot(STEPS.high, STEPS.foot);
const LEANS = Math.atan2(STEPS.foot, STEPS.high);
const PLANK = 0.12;
const BUCKET = 0.55;
/** The roller stands on the ground and leans on the cloth. */
const POLE = { long: 4.6, turn: 0.3, x: 0.55, z: -0.9 };

const legs = [-1, 1].flatMap((side) =>
  [-1, 1].map(
    (end): Block => ({
      size: [0.12, LEG, 0.12],
      at: [(side * STEPS.wide) / 2, (STEPS.high - LEG) / 2, (end * STEPS.foot) / 2],
      colour: DARK_WOOD,
      turn: [-end * LEANS, 0, 0],
    }),
  ),
);

const steps = Array.from({ length: STEPS.count }, (_, i): Block => {
  const part = (i + 1) / (STEPS.count + 1);
  return {
    size: [STEPS.wide, 0.1, 0.24],
    at: [0, STEPS.high * part, STEPS.foot * (1 - part)],
    colour: WOOD,
  };
});

/** A bucket of sky. Some of it has run over the edge. */
const bucket: readonly Block[] = [
  { size: [BUCKET, BUCKET, BUCKET], at: [0, STEPS.high + PLANK, 0], colour: DARK_GREY },
  {
    size: [BUCKET + 0.06, 0.1, BUCKET + 0.06],
    at: [0, STEPS.high + PLANK + BUCKET, 0],
    colour: BLUE_SKY,
  },
  {
    size: [0.12, 0.34, 0.06],
    at: [-0.12, STEPS.high + PLANK + 0.24, BUCKET / 2],
    colour: BLUE_SKY,
  },
  { size: [0.1, 0.2, 0.06], at: [0.12, STEPS.high + PLANK + 0.38, BUCKET / 2], colour: BLUE_SKY },
];

const tools: readonly Block[] = [
  ...legs,
  ...steps,
  { size: [STEPS.wide + 0.3, PLANK, 0.7], at: [0, STEPS.high, 0], colour: WOOD },
  ...bucket,
  {
    size: [0.09, POLE.long, 0.09],
    at: [POLE.x, 0, POLE.z],
    colour: DARK_WOOD,
    turn: [0, 0, -POLE.turn],
  },
  {
    size: [0.24, 0.9, 0.24],
    at: [POLE.x + (Math.sin(POLE.turn) * POLE.long) / 2, POLE.long - 0.5, POLE.z],
    colour: BLUE_SKY,
    turn: [0, 0, -POLE.turn],
  },
];

/** What the painter has left at the left wall. Whoever runs along it sees at once what the sky is. */
export function createLadder(): Mesh {
  const ladder = buildBlocks(tools);
  ladder.position.set(LADDER.x, PLAIN, LADDER.z);
  return ladder;
}
