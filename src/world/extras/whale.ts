import { Group } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { buildBlocks } from '../../shared/blocks.ts';
import { createBubble } from '../../shared/bubble.ts';
import { BLUE, INK, LIGHT_GREY, MINT, RED, WHITE, YELLOW } from '../../shared/colours.ts';
import type { Extra } from './contract.ts';
import { WHALE } from './texts.ts';

/** Seconds: under water, on the way up or down, and at the top when nobody or somebody is near. */
const AWAY = 1.1;
const WAY = 1.2;
const STAYS = 1.5;
const STAYS_FOR_GUESTS = 5;
const NEAR = 8;
/** So deep that even his containers are under water. */
const DEEP = 2.5;
/** He shows his good side: the head to the right and a little to the camera. */
const TURN = -0.45;

const buildBody = () =>
  buildBlocks([
    { size: [2.5, 1.1, 1.4], at: [0, -0.35, 0], colour: BLUE },
    { size: [0.5, 0.8, 1.2], at: [1.4, -0.25, 0], colour: BLUE },
    { size: [2.7, 0.3, 1.44], at: [0.15, -0.36, 0], colour: WHITE },
    { size: [0.16, 0.18, 1.48], at: [0.95, 0.35, 0], colour: WHITE },
    { size: [0.09, 0.12, 1.52], at: [0.98, 0.37, 0], colour: INK },
    { size: [0.5, 0.05, 1.45], at: [1.02, 0.12, 0], colour: INK },
    { size: [0.5, 0.1, 0.5], at: [0.3, 0, 0.9], colour: BLUE, turn: [0.4, 0, 0] },
    // Three containers, two below and one on top.
    { size: [0.8, 0.42, 0.62], at: [-0.75, 0.75, 0], colour: RED },
    { size: [0.8, 0.42, 0.62], at: [0.1, 0.75, 0], colour: YELLOW },
    { size: [0.8, 0.42, 0.62], at: [-0.35, 1.17, 0], colour: MINT },
  ]);

/** The zero point is where the tail begins. */
const buildTail = () =>
  buildBlocks([
    { size: [0.7, 0.4, 0.6], at: [-0.25, -0.1, 0], colour: BLUE, turn: [0, 0, -0.5] },
    { size: [0.4, 0.14, 1.5], at: [-0.65, 0.3, 0], colour: BLUE, turn: [0, 0, -0.5] },
  ]);

const buildJet = () =>
  buildBlocks([
    { size: [0.12, 0.8, 0.12], at: [0, 0, 0], colour: WHITE },
    { size: [0.42, 0.12, 0.14], at: [0.2, 0.76, 0], colour: WHITE },
    { size: [0.42, 0.12, 0.14], at: [-0.2, 0.76, 0], colour: WHITE },
    { size: [0.12, 0.3, 0.14], at: [0.4, 0.5, 0], colour: WHITE },
    { size: [0.12, 0.3, 0.14], at: [-0.4, 0.5, 0], colour: WHITE },
  ]);

/** The ring on the water around him. */
const buildFoam = () =>
  buildBlocks([
    { size: [3.6, 0.04, 0.12], at: [0, 0, 0.98], colour: LIGHT_GREY },
    { size: [3.6, 0.04, 0.12], at: [0, 0, -0.98], colour: LIGHT_GREY },
    { size: [0.12, 0.04, 1.7], at: [1.95, 0, 0], colour: LIGHT_GREY },
    { size: [0.12, 0.04, 1.7], at: [-1.95, 0, 0], colour: LIGHT_GREY },
  ]);

/** A whale who brings containers. His zero point is the water, under it nobody sees him. */
export function createWhale(): Extra {
  const tail = buildTail();
  tail.position.set(-1.2, 0.2, 0);
  const jet = buildJet();
  jet.position.set(0.75, 0.75, 0);
  const whale = new Group().add(buildBody(), tail, jet);
  const foam = buildFoam();
  foam.rotation.y = TURN;
  whale.rotation.y = TURN;
  const bubble = createBubble(WHALE);
  bubble.view.position.set(0.5, 1.85, 0);
  let steps = 0;
  /** Seconds since he began to come up, and how long he has been at the top. */
  let since = -AWAY;
  let top = 0;
  /** From 0, under water, to 1. */
  const height = () => smooth(since / WAY) - smooth((since - WAY - top) / WAY);
  return {
    view: new Group().add(whale, foam, bubble.view),
    obstacles: [],
    step({ x, z }) {
      steps++;
      since += STEP_SECONDS;
      const stays = Math.hypot(x, z) < NEAR ? STAYS_FOR_GUESTS : STAYS;
      const isAtTop = since > WAY && top < stays && since - WAY - top < STEP_SECONDS * 2;
      if (isAtTop) top = since - WAY;
      if (since > WAY + top + WAY) {
        since = -AWAY;
        top = 0;
      }
      bubble.step(isAtTop);
    },
    draw(share) {
      const now = (steps + share) * STEP_SECONDS;
      const up = height();
      whale.visible = up > 0;
      foam.visible = up > 0.3;
      whale.position.y = (up - 1) * DEEP + Math.sin(now * 2) * 0.05 * up;
      whale.rotation.z = (1 - up) * 0.25 + Math.sin(now * 1.4) * 0.03;
      foam.scale.setScalar(0.96 + Math.sin(now * 2) * 0.04);
      tail.rotation.z = Math.sin(now * 2.6) * 0.22;
      const blow = up === 1 ? 0.8 + Math.sin(now * 9) * 0.2 : 0;
      jet.visible = blow > 0;
      jet.scale.y = blow || 1;
      bubble.draw();
    },
  };
}
