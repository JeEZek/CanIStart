import { Group } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createPlate } from '../../shared/board.ts';
import type { Models } from '../../shared/model.ts';
import type { Extra } from './contract.ts';
import { BROOM } from './texts.ts';

const CAKE = { x: -1.45, z: 0.4 };
const LAMP = -0.45;
/** The hill goes up to this side, so the card stands high. */
const CARD = { x: 1.42, y: 1.42, z: 0.19, tilt: 0.03, colour: 0xfffaee };
/** The flame of the candle dances: how much it leans and how much it grows. */
const FLAME = { lean: 0.22, grows: 0.16, pace: 7 };

/** A lamp that falls over and a broom that holds it. It was only for a few days, today is its birthday. */
export function createBroom({ broom: model }: Models): Extra {
  const card = createPlate(1.3, 0.62, BROOM, CARD.colour);
  card.position.set(CARD.x, CARD.y, CARD.z);
  card.rotation.z = CARD.tilt;
  // A sheet behind it, a part of the model, throws its shadow.
  card.castShadow = false;
  const { flame } = model.parts(['flame']);
  let steps = 0;
  return {
    view: new Group().add(model.view, card),
    obstacles: [
      { ...CAKE, radius: 0.4, top: 0.85 },
      { x: LAMP, z: 0, radius: 0.3 },
      { x: 0.3, z: 0, radius: 0.3 },
      { x: 0.85, z: 0.1, radius: 0.3 },
      { x: 1.55, z: 0.1, radius: 0.3 },
    ],
    step() {
      steps++;
    },
    draw(share) {
      const now = (steps + share) * STEP_SECONDS * FLAME.pace;
      flame.rotation.z = Math.sin(now) * Math.sin(now * 0.37) * FLAME.lean;
      flame.rotation.x = Math.sin(now * 0.71) * FLAME.lean * 0.5;
      flame.scale.y = 1 + Math.sin(now * 1.9) * FLAME.grows;
    },
  };
}
