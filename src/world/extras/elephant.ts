import { Group } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { buildBlocks } from '../../shared/blocks.ts';
import { createBubble } from '../../shared/bubble.ts';
import { GREY, INK, LIGHT_GREY, SKIN, WHITE } from '../../shared/colours.ts';
import type { Extra } from './contract.ts';
import { ELEPHANT } from './texts.ts';

const HEARS = 5;
/** He calls, takes a breath and calls again, in steps. */
const CALL = 170;
const BREATH = 80;
const LIFTS = 24;
/** He looks a little to the side, so that everybody sees his ears and his back. */
const TURN = 0.45;
const NECK = { y: 1.62, z: 0.95 };

const buildBody = () =>
  buildBlocks([
    { size: [1.35, 1.1, 1.7], at: [0, 0.75, -0.15], colour: GREY },
    { size: [1, 0.95, 0.75], at: [0, 1.25, 0.8], colour: GREY },
    { size: [0.08, 0.7, 0.08], at: [0, 0.8, -1.05], colour: GREY, turn: [-0.2, 0, 0] },
    ...[-1, 1].flatMap((side) => [
      { size: [0.42, 0.9, 0.42], at: [side * 0.42, -0.1, 0.4], colour: GREY } as const,
      { size: [0.42, 0.9, 0.42], at: [side * 0.42, -0.1, -0.7], colour: GREY } as const,
      { size: [0.44, 0.12, 0.1], at: [side * 0.42, 0, 0.6], colour: WHITE } as const,
      { size: [0.14, 0.16, 0.06], at: [side * 0.33, 1.78, 1.18], colour: INK } as const,
      {
        size: [0.11, 0.42, 0.11],
        at: [side * 0.32, 1.12, 1.3],
        colour: WHITE,
        turn: [-0.6, 0, 0],
      } as const,
    ]),
  ]);

/** An ear that grows to the side from its zero point. */
const buildEar = (side: number) =>
  buildBlocks([
    { size: [0.75, 0.95, 0.1], at: [side * 0.36, -0.5, 0], colour: GREY },
    { size: [0.5, 0.65, 0.04], at: [side * 0.38, -0.36, 0.06], colour: SKIN },
  ]);

/** The trunk has two halves, each hangs down from its zero point. */
const buildUpper = () => buildBlocks([{ size: [0.32, 0.7, 0.3], at: [0, -0.66, 0], colour: GREY }]);
const buildLower = () =>
  buildBlocks([
    { size: [0.25, 0.62, 0.24], at: [0, -0.6, 0], colour: GREY },
    { size: [0.27, 0.08, 0.26], at: [0, -0.62, 0], colour: LIGHT_GREY },
  ]);

/** A friendly elephant. He never forgets the name of his database. */
export function createElephant(): Extra {
  const upper = buildUpper();
  upper.position.set(0, NECK.y, NECK.z + 0.32);
  const lower = buildLower();
  lower.position.y = -0.6;
  upper.add(lower);
  const ears = [-1, 1].map((side) => {
    const ear = buildEar(side);
    ear.position.set(side * 0.46, 1.95, 0.75);
    return { ear, side };
  });
  const elephant = new Group().add(buildBody(), upper, ...ears.map(({ ear }) => ear));
  elephant.rotation.y = TURN;
  const bubble = createBubble(ELEPHANT);
  bubble.view.position.set(0, 2.75, 0.5);
  let steps = 0;
  let pace = 0;
  let lifted = 0;
  return {
    view: new Group().add(elephant, bubble.view),
    obstacles: [
      { x: 0.35, z: 0.75, radius: 0.85 },
      { x: -0.2, z: -0.4, radius: 0.9 },
    ],
    step({ x, z }) {
      steps++;
      pace = Math.hypot(x, z) < HEARS ? (pace + 1) % (CALL + BREATH) : 0;
      const isCalling = pace > 0 && pace < CALL;
      lifted = Math.min(1, Math.max(0, lifted + (isCalling ? 1 : -1) / LIFTS));
      bubble.step(isCalling);
    },
    draw(share) {
      const now = (steps + share) * STEP_SECONDS;
      const up = smooth(lifted);
      upper.rotation.x = -0.15 - up * 1.75 + Math.sin(now * 1.1) * 0.08;
      upper.rotation.z = Math.sin(now * 1.5) * 0.22 * (1 - up);
      lower.rotation.x = -0.25 - up * 0.75 + Math.sin(now * 1.1 - 0.8) * 0.12;
      for (const { ear, side } of ears) {
        ear.rotation.y = side * (0.35 + Math.sin(now * 2) * 0.16 + up * Math.sin(now * 9) * 0.2);
      }
      bubble.draw();
    },
  };
}
