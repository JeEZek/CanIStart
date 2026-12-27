import type { Object3D } from 'three/webgpu';
import type { Model } from '../../shared/model.ts';
import { blink } from './alive.ts';

const BREATHES = { wide: 0.02, pace: 2.4 };
/** Now and then he shakes his wings for a moment: how high the wave has to be for that, and how far they go. */
const SHAKES = { pace: 0.7, from: 0.9, wide: 3 };
const WINGS = { folded: 0.02, open: 0.7 };
const TAIL = { swings: 0.12, pace: 1.7 };
const CREST = { folded: 0.35, up: 0.5 };
/** So far a lid goes down over an eye. Whoever doubts holds one of them half down. */
const LID = { shut: 2, half: 1.45 };
/** One brow goes up and the other one comes down. */
const BROWS = { up: 0.04, turned: 0.35 };

interface Bird {
  /** Turns him around, his feet are the zero point. */
  readonly feet: Object3D;
  /** Bows. */
  readonly body: Object3D;
  readonly head: Object3D;
  /** `spread` opens the wings and the crest, `doubt` pulls down a lid and shows his brows. Both go from 0 to 1. */
  draw(now: number, spread: number, doubt: number): void;
}

/** The parrot of the forest. The robot has one too. */
export function createBird(model: Model): Bird {
  const { bird, body, head, tail, crest, wingL, wingR, lidL, lidR, browL, browR } = model.parts([
    ...(['bird', 'body', 'head', 'tail', 'crest', 'wingL', 'wingR'] as const),
    ...(['lidL', 'lidR', 'browL', 'browR'] as const),
  ]);
  const high = browL.position.y;
  return {
    feet: bird,
    body,
    head,
    draw(now, spread, doubt) {
      body.scale.x = 1 + Math.sin(now * BREATHES.pace) * BREATHES.wide;
      const shakes = Math.max(0, Math.sin(now * SHAKES.pace) - SHAKES.from) * SHAKES.wide;
      const wide = WINGS.folded + spread * WINGS.open + shakes;
      wingR.rotation.z = wide;
      wingL.rotation.z = -wide;
      tail.rotation.x = Math.sin(now * TAIL.pace) * TAIL.swings;
      crest.rotation.x = -CREST.folded + spread * CREST.up;
      const shut = 1 - blink(now);
      lidR.rotation.x = shut * LID.shut;
      lidL.rotation.x = Math.max(shut * LID.shut, doubt * LID.half);
      browL.scale.setScalar(doubt);
      browR.scale.setScalar(doubt);
      browL.position.y = high - doubt * BROWS.up * 0.5;
      browR.position.y = high + doubt * BROWS.up;
      browL.rotation.z = -doubt * BROWS.turned;
      browR.rotation.z = -doubt * BROWS.turned;
    },
  };
}
