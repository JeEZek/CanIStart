import { Group } from 'three/webgpu';
import { closer } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { buildBlocks } from '../../shared/blocks.ts';
import { createBubble } from '../../shared/bubble.ts';
import { BLUE, DARK_GREY, INK, MINT, RED, WHITE, YELLOW } from '../../shared/colours.ts';
import type { Extra } from './contract.ts';
import { PARROT } from './texts.ts';

const HEARS = 4.5;
const BRANCH = 1.5;
/** A bow in steps: he draws himself up, goes down, stays there and comes up again. */
const DRAWN_UP = 8;
const BOWED = 60;
const DEEP = 1.15;
const PROUD = -0.25;
/** He turns to the visitor, but never so far to the front that nobody sees how deep he bows. */
const LEAST_TURN = 0.8;
const MOST_TURN = 1.3;
/** Right in front of him the visitor may cross the middle a little before he changes the side. */
const MIDDLE = 0.4;

/** The parrot looks along Z, his feet are the zero point. */
export const buildParrot = () =>
  buildBlocks([
    { size: [0.36, 0.5, 0.4], at: [0, 0.06, 0], colour: RED, turn: [0.25, 0, 0] },
    { size: [0.2, 0.7, 0.08], at: [0, -0.42, -0.36], colour: BLUE, turn: [0.45, 0, 0] },
    { size: [0.08, 0.72, 0.1], at: [0, -0.46, -0.37], colour: YELLOW, turn: [0.45, 0, 0] },
    { size: [0.36, 0.34, 0.36], at: [0, 0.52, 0.1], colour: RED },
    { size: [0.14, 0.18, 0.18], at: [0, 0.54, 0.34], colour: WHITE },
    { size: [0.1, 0.1, 0.1], at: [0, 0.48, 0.36], colour: INK },
    { size: [0.06, 0.24, 0.1], at: [0, 0.84, 0.14], colour: YELLOW, turn: [-0.3, 0, 0] },
    { size: [0.06, 0.2, 0.1], at: [0, 0.82, 0.02], colour: BLUE, turn: [-0.6, 0, 0] },
    ...[-1, 1].flatMap((side) => [
      { size: [0.03, 0.16, 0.16], at: [side * 0.19, 0.64, 0.16], colour: WHITE } as const,
      { size: [0.03, 0.08, 0.08], at: [side * 0.2, 0.68, 0.18], colour: INK } as const,
      { size: [0.1, 0.08, 0.14], at: [side * 0.1, -0.02, 0.06], colour: DARK_GREY } as const,
    ]),
  ]);

/** A wing that hangs down from its zero point, with three colours. */
const buildWing = () =>
  buildBlocks([
    { size: [0.08, 0.18, 0.34], at: [0, -0.16, 0], colour: YELLOW },
    { size: [0.07, 0.14, 0.32], at: [0, -0.3, -0.03], colour: MINT },
    { size: [0.06, 0.18, 0.28], at: [0, -0.46, -0.07], colour: BLUE },
  ]);

/** A thin dead tree on the right with one bare branch for the parrot. */
const buildTree = () =>
  buildBlocks([
    { size: [0.24, 3.1, 0.24], at: [1.05, -0.1, -0.2], colour: DARK_GREY },
    {
      size: [1.6, 0.1, 0.1],
      at: [0.3, BRANCH - 0.1, -0.05],
      colour: DARK_GREY,
      turn: [0, 0.12, 0],
    },
    { size: [0.7, 0.08, 0.08], at: [1.35, 2.1, -0.2], colour: DARK_GREY, turn: [0, 0, 0.7] },
    { size: [0.6, 0.08, 0.08], at: [0.85, 2.6, -0.2], colour: DARK_GREY, turn: [0, 0, -0.8] },
  ]);

/** A parrot who agrees with everybody, deeply and at once. */
export function createParrot(): Extra {
  const wings = [-1, 1].map((of) => {
    const wing = buildWing();
    wing.position.set(of * 0.22, 0.5, -0.02);
    return { wing, of };
  });
  const parrot = new Group().add(buildParrot(), ...wings.map(({ wing }) => wing));
  parrot.position.y = BRANCH;
  // First he turns to the visitor, then he bows to him.
  parrot.rotation.order = 'YXZ';
  parrot.rotation.y = -LEAST_TURN;
  const bubble = createBubble(PARROT);
  bubble.view.position.set(-0.1, BRANCH + 1.05, 0);
  let steps = 0;
  /** Steps since the last bow began. */
  let since = BOWED;
  let bow = 0;
  let side = -1;
  let wasNear = false;
  let wasRising = false;
  return {
    view: new Group().add(parrot, buildTree(), bubble.view),
    obstacles: [{ x: 1.05, z: -0.2, radius: 0.2 }],
    step({ x, z, rise }) {
      steps++;
      const isNear = Math.hypot(x, z) < HEARS;
      const isRising = rise > 0;
      const isAsked = isNear && (!wasNear || (isRising && !wasRising));
      since = isAsked ? 0 : since + 1;
      wasNear = isNear;
      wasRising = isRising;
      if (since < DRAWN_UP) bow = closer(bow, PROUD);
      else bow = closer(bow, since < BOWED ? DEEP : 0);
      if (isNear && Math.abs(x) > MIDDLE) side = Math.sign(x);
      const turn = Math.min(MOST_TURN, Math.max(LEAST_TURN, Math.abs(Math.atan2(x, z))));
      parrot.rotation.y = closer(parrot.rotation.y, side * (isNear ? turn : LEAST_TURN));
      bubble.step(isNear);
    },
    draw(share) {
      const now = (steps + share) * STEP_SECONDS;
      parrot.rotation.x = bow + Math.sin(now * 1.3) * 0.04;
      parrot.rotation.z = Math.sin(now * 0.8) * 0.05;
      const spread = 0.08 + Math.max(0, bow) * 0.7 + Math.max(0, Math.sin(now * 0.7) - 0.9) * 3;
      for (const { wing, of } of wings) wing.rotation.z = of * spread;
      bubble.draw();
    },
  };
}
