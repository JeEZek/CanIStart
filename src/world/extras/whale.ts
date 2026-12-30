import { Group } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createBubble } from '../../shared/bubble.ts';
import type { Models } from '../../shared/model.ts';
import type { Extra } from './contract.ts';
import { WHALE } from './texts.ts';

/** Seconds: under water, on the way up or down, and at the top when nobody or somebody is near. */
const AWAY = 1.1;
const WAY = 1.2;
const STAYS = 1.5;
const STAYS_FOR_GUESTS = 5;
const NEAR = 8;
/** From farther away nobody can read what he says. */
const READS = 30;
/** So deep that nobody sees him any more. */
const DEEP = 2.5;
/** He looks at the camera and a little to the road. */
const TURN = -0.22;
/** He swims in place: how far and how often. */
const FLOATS = { high: 0.05, leans: 0.03, pace: 2 };
/** His sides get wider while he breathes in. */
const BREATH = { wide: 0.025, pace: 1.5 };
const FINS = { angle: 0.28, pace: 2.6 };
const JET = { shakes: 0.2, pace: 9 };

/** A whale who comes up and says something. His zero point is the water, under it nobody sees him. */
export function createWhale({ whale: model }: Models): Extra {
  const { whale, finL, finR, tail, jet, foam } = model.parts([
    'whale',
    'finL',
    'finR',
    'tail',
    'jet',
    'foam',
  ]);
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
    view: new Group().add(model.view, bubble.view),
    obstacles: [],
    step({ x, z }) {
      steps++;
      since += STEP_SECONDS;
      const away = Math.hypot(x, z);
      const stays = away < NEAR ? STAYS_FOR_GUESTS : STAYS;
      const isAtTop = since > WAY && top < stays && since - WAY - top < STEP_SECONDS * 2;
      if (isAtTop) top = since - WAY;
      if (since > WAY + top + WAY) {
        since = -AWAY;
        top = 0;
      }
      bubble.step(isAtTop && away < READS);
    },
    draw(share) {
      const now = (steps + share) * STEP_SECONDS;
      const up = height();
      model.view.visible = up > 0;
      const floats = Math.sin(now * FLOATS.pace);
      whale.position.y = (up - 1) * DEEP + floats * FLOATS.high * up;
      whale.rotation.z = Math.sin(now * FLOATS.pace * 0.7) * FLOATS.leans;
      // First his head comes out, then the rest.
      whale.rotation.x = (up - 1) * 0.25;
      whale.scale.x = whale.scale.z = 1 + Math.sin(now * BREATH.pace) * BREATH.wide;
      foam.scale.setScalar(up > 0.3 ? 0.96 + floats * 0.04 : 0);
      const flap = Math.sin(now * FINS.pace) * FINS.angle;
      finR.rotation.z = flap;
      finL.rotation.z = -flap;
      tail.rotation.x = -flap;
      jet.scale.y = up === 1 ? 1 - JET.shakes + Math.sin(now * JET.pace) * JET.shakes : 0;
      bubble.draw();
    },
  };
}
