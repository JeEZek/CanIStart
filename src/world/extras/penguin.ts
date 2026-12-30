import { Group } from 'three/webgpu';
import { closer } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createBubble } from '../../shared/bubble.ts';
import type { Models } from '../../shared/model.ts';
import { blink, lookAt } from './alive.ts';
import type { Extra } from './contract.ts';
import { PENGUIN } from './texts.ts';

const HEARS = 4;
/** The height of his block of ice. */
const ICE = 0.45;
const EXCITED_IN_STEPS = 15;
const HOP = { high: 0.28, pace: 7 };
/** He shifts his weight from one foot to the other: how far, how much he leans, and how high the free foot goes. */
const WADDLE = { aside: 0.05, leans: 0.11, foot: 0.06, pace: 4 };
/** So far his body and then his head turn to the visitor. */
const TURNS = { body: 0.6, head: 0.5, pace: 0.9 };
/** The wings hang a little away from him. When he is happy they go up and beat. */
const WINGS = { open: 0.1, lifted: 1.1, beat: 0.55, fast: 22 };
const SCARF = { swings: 0.12, flies: 0.7 };

/** A small penguin on a block of ice. He is happy about everybody who comes. */
export function createPenguin({ penguin: model }: Models): Extra {
  const { penguin, body, head, end, wingL, wingR, footL, footR, eyeL, eyeR } = model.parts([
    ...(['penguin', 'body', 'head', 'end', 'wingL', 'wingR'] as const),
    ...(['footL', 'footR', 'eyeL', 'eyeR'] as const),
  ]);
  const sole = footL.position.y;
  const bubble = createBubble(PENGUIN);
  bubble.view.position.set(0, ICE + 1.5, 0);
  let steps = 0;
  /** From 0, he waddles quietly, to 1, he hops. */
  let joy = 0;
  let turn = 0;
  return {
    view: new Group().add(model.view, bubble.view),
    obstacles: [
      { x: 0, z: 0, radius: 0.25 },
      // On ice nobody stands for long.
      { x: 0, z: 0, radius: 0.7, top: ICE },
    ],
    step(visitor) {
      steps++;
      const isNear = Math.hypot(visitor.x, visitor.z) < HEARS;
      joy = Math.min(1, Math.max(0, joy + (isNear ? 1 : -1) / EXCITED_IN_STEPS));
      const looksAround = Math.sin(steps * STEP_SECONDS * TURNS.pace);
      turn = closer(turn, isNear ? lookAt(visitor, 1) : looksAround);
      bubble.step(isNear);
    },
    draw(share) {
      const now = (steps + share) * STEP_SECONDS;
      const waddle = Math.sin(now * WADDLE.pace);
      const hop = Math.abs(Math.sin(now * HOP.pace)) * joy;
      penguin.position.set(waddle * WADDLE.aside, ICE + hop * HOP.high, 0);
      penguin.rotation.y = turn * TURNS.body;
      head.rotation.y = turn * TURNS.head;
      head.rotation.z = -waddle * WADDLE.leans * 0.6;
      body.rotation.z = -waddle * WADDLE.leans;
      // At the top of a hop he is long, on the ground he is short.
      body.scale.y = 1 + joy * 0.05 * (hop * 2 - 1) + Math.sin(now * 1.9) * 0.012;
      footL.position.y = sole + Math.max(0, waddle) * WADDLE.foot * (1 - joy);
      footR.position.y = sole + Math.max(0, -waddle) * WADDLE.foot * (1 - joy);
      const beat = Math.sin(now * WINGS.fast) * WINGS.beat;
      const flap = WINGS.open + waddle * 0.05 + joy * (WINGS.lifted + beat);
      wingR.rotation.z = flap;
      wingL.rotation.z = -flap;
      end.rotation.x = -hop * SCARF.flies;
      end.rotation.z = -waddle * SCARF.swings;
      eyeL.scale.y = eyeR.scale.y = blink(now, 1);
      bubble.draw();
    },
  };
}
