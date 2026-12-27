import { Group } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { createBubble } from '../../shared/bubble.ts';
import { INK, RED, SKY, WATER, WHITE, YELLOW } from '../../shared/colours.ts';
import type { Extra } from './contract.ts';
import { PENGUIN } from './texts.ts';

const HEARS = 4;
const ICE = 0.45;
const EXCITED_IN_STEPS = 15;
const HOP = 0.28;

const both = (block: (side: number) => Block): Block[] => [-1, 1].map(block);

const buildPenguin = () =>
  buildBlocks([
    { size: [0.56, 0.66, 0.44], at: [0, 0.06, 0], colour: INK },
    { size: [0.42, 0.54, 0.04], at: [0, 0.08, 0.22], colour: WHITE },
    { size: [0.46, 0.36, 0.4], at: [0, 0.76, 0], colour: INK },
    { size: [0.6, 0.12, 0.5], at: [0, 0.68, 0], colour: RED },
    { size: [0.13, 0.32, 0.06], at: [0.14, 0.4, 0.27], colour: RED },
    { size: [0.14, 0.08, 0.16], at: [0, 0.86, 0.26], colour: YELLOW },
    ...both((side) => ({ size: [0.17, 0.17, 0.04], at: [side * 0.12, 0.91, 0.2], colour: WHITE })),
    ...both((side) => ({ size: [0.07, 0.09, 0.04], at: [side * 0.1, 0.94, 0.22], colour: INK })),
    ...both((side) => ({ size: [0.22, 0.08, 0.34], at: [side * 0.15, 0, 0.1], colour: YELLOW })),
  ]);

const buildIce = () =>
  buildBlocks([
    { size: [1.5, ICE + 0.1, 1.2], at: [0, -0.1, 0], colour: SKY },
    { size: [1.3, 0.03, 1], at: [0, ICE, 0], colour: WHITE },
    { size: [0.5, 0.28, 0.5], at: [-0.72, -0.05, 0.42], colour: SKY, turn: [0, 0.5, 0] },
    // It has begun to melt.
    { size: [2.1, 0.03, 1.8], at: [0, 0, 0.05], colour: WATER },
  ]);

/** A small penguin on a block of ice. He is happy about everybody who comes. */
export function createPenguin(): Extra {
  const wings = [-1, 1].map((side) => {
    const wing = buildBlocks([{ size: [0.08, 0.46, 0.26], at: [0, -0.44, 0], colour: INK }]);
    wing.position.set(side * 0.31, 0.64, 0);
    return { wing, side };
  });
  const penguin = new Group().add(buildPenguin(), ...wings.map(({ wing }) => wing));
  const bubble = createBubble(PENGUIN);
  bubble.view.position.set(0, ICE + 1.5, 0);
  let steps = 0;
  /** From 0, he waddles quietly, to 1, he hops. */
  let joy = 0;
  return {
    view: new Group().add(penguin, bubble.view, buildIce()),
    obstacles: [{ x: 0, z: 0, radius: 0.8 }],
    step({ x, z }) {
      steps++;
      const isNear = Math.hypot(x, z) < HEARS;
      joy = Math.min(1, Math.max(0, joy + (isNear ? 1 : -1) / EXCITED_IN_STEPS));
      bubble.step(isNear);
    },
    draw(share) {
      const now = (steps + share) * STEP_SECONDS;
      const waddle = Math.sin(now * 4);
      penguin.position.set(waddle * 0.05, ICE + 0.03 + Math.abs(Math.sin(now * 7)) * HOP * joy, 0);
      penguin.rotation.set(0, Math.sin(now * 0.9) * 0.35 * (1 - joy), waddle * 0.11);
      const flap = 0.2 + waddle * 0.06 + joy * (1 + Math.sin(now * 22) * 0.6);
      for (const { wing, side } of wings) wing.rotation.z = side * flap;
      bubble.draw();
    },
  };
}
