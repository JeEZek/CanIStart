import type { Object3D } from 'three/webgpu';
import type { Model } from '../../shared/model.ts';
import { blink } from './alive.ts';

const BREATHES = { wide: 0.02, pace: 2.4 };
/** Now and then he shakes his wings for a moment: how high the wave has to be for that, and how far they go. */
const SHAKES = { pace: 0.7, from: 0.9, wide: 3 };
const WINGS = { folded: 0.02, open: 0.7 };
const TAIL = { swings: 0.12, pace: 1.7 };
const CREST = { folded: 0.35, up: 0.5 };
/** So far a lid goes down over an eye. */
const LID = 2;

interface Bird {
  /** Turns him around, his feet are the zero point. */
  readonly feet: Object3D;
  /** Bows. */
  readonly body: Object3D;
  readonly head: Object3D;
  /** `spread` opens the wings and the crest, from 0 to 1. */
  draw(now: number, spread: number): void;
}

/** The parrot of the forest. */
export function createBird(model: Model): Bird {
  const { bird, body, head, tail, crest, wingL, wingR, lidL, lidR, browL, browR } = model.parts([
    ...(['bird', 'body', 'head', 'tail', 'crest', 'wingL', 'wingR'] as const),
    ...(['lidL', 'lidR', 'browL', 'browR'] as const),
  ]);
  // Brows are for somebody who doubts, and he agrees with everybody.
  for (const brow of [browL, browR]) brow.scale.setScalar(0);
  return {
    feet: bird,
    body,
    head,
    draw(now, spread) {
      body.scale.x = 1 + Math.sin(now * BREATHES.pace) * BREATHES.wide;
      const shakes = Math.max(0, Math.sin(now * SHAKES.pace) - SHAKES.from) * SHAKES.wide;
      const wide = WINGS.folded + spread * WINGS.open + shakes;
      wingR.rotation.z = wide;
      wingL.rotation.z = -wide;
      tail.rotation.x = Math.sin(now * TAIL.pace) * TAIL.swings;
      crest.rotation.x = -CREST.folded + spread * CREST.up;
      lidL.rotation.x = lidR.rotation.x = (1 - blink(now)) * LID;
    },
  };
}
