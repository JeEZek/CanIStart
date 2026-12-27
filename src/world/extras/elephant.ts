import { Group } from 'three/webgpu';
import { closer, smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createBubble } from '../../shared/bubble.ts';
import type { Models } from '../../shared/model.ts';
import { blink, lookAt } from './alive.ts';
import type { Extra } from './contract.ts';
import { ELEPHANT } from './texts.ts';

const HEARS = 5;
/** He calls, takes a breath and calls again, in steps. */
const CALL = 170;
const BREATH = 80;
const LIFTS = 24;
/** He looks a little to the side, so that everybody sees his ears and his back. */
const TURN = 0.45;
/** So far his head follows the visitor. */
const NECK = 0.55;
const BREATHES = { wide: 0.014, high: 0.008, pace: 1.6 };

/** The joints of the trunk from the head to its end, and how far each one goes up when he calls. */
const TRUNK = ['trunk1', 'trunk2', 'trunk3', 'trunk4'] as const;
const UP = [-1.3, -0.75, -0.4, -0.1];
/** He lifts it past his face, not in front of it. */
const PAST_HIS_FACE = 0.33;
/** A soft wave runs through it all the time, every joint is a little later. */
const WAVE = { aside: 0.09, front: 0.05, pace: 1.5, later: 0.7 };

const EARS = { open: 0.12, waves: 0.14, pace: 2, claps: 0.24, fast: 9 };
const TAIL = { wags: 0.35, pace: 2.3 };

/** A friendly elephant. He never forgets the name of his database. */
export function createElephant({ elephant: model }: Models): Extra {
  const parts = model.parts([
    ...(['body', 'tail', 'head', 'earL', 'earR', 'eyeL', 'eyeR'] as const),
    ...TRUNK,
  ]);
  const { body, tail, head, earL, earR, eyeL, eyeR } = parts;
  const trunk = TRUNK.map((name) => parts[name]);
  model.view.rotation.y = TURN;
  const neck = head.position.y;
  const bubble = createBubble(ELEPHANT);
  bubble.view.position.set(0, 2.75, 0.5);
  let steps = 0;
  let pace = 0;
  let lifted = 0;
  return {
    view: new Group().add(model.view, bubble.view),
    obstacles: [
      { x: 0.35, z: 0.75, radius: 0.85 },
      { x: -0.2, z: -0.4, radius: 0.9 },
    ],
    step(visitor) {
      steps++;
      const isNear = Math.hypot(visitor.x, visitor.z) < HEARS;
      pace = isNear ? (pace + 1) % (CALL + BREATH) : 0;
      const isCalling = pace > 0 && pace < CALL;
      lifted = Math.min(1, Math.max(0, lifted + (isCalling ? 1 : -1) / LIFTS));
      head.rotation.y = closer(head.rotation.y, isNear ? lookAt(visitor, NECK, TURN) : 0);
      bubble.step(isCalling);
    },
    draw(share) {
      const now = (steps + share) * STEP_SECONDS;
      const up = smooth(lifted);
      const breath = Math.sin(now * BREATHES.pace);
      body.scale.x = 1 + breath * BREATHES.wide;
      body.scale.y = 1 + breath * BREATHES.high;
      head.position.y = neck * body.scale.y;
      head.rotation.x = Math.sin(now * BREATHES.pace - 1) * 0.02 - up * 0.12;
      trunk.forEach((joint, i) => {
        const wave = now * WAVE.pace - i * WAVE.later;
        joint.rotation.x = up * (UP[i] ?? 0) + Math.sin(wave * 0.7) * WAVE.front;
        joint.rotation.z = Math.sin(wave) * WAVE.aside * (1 - up) + up * PAST_HIS_FACE;
      });
      const flap =
        EARS.open +
        Math.sin(now * EARS.pace) * EARS.waves +
        up * Math.sin(now * EARS.fast) * EARS.claps;
      earR.rotation.y = flap;
      earL.rotation.y = -flap;
      tail.rotation.z = Math.sin(now * TAIL.pace) * TAIL.wags;
      eyeL.scale.y = eyeR.scale.y = blink(now);
      bubble.draw();
    },
  };
}
