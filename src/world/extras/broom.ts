import { Group } from 'three/webgpu';
import { createPlate } from '../../shared/board.ts';
import type { Models } from '../../shared/model.ts';
import type { Extra } from './contract.ts';
import { BROOM } from './texts.ts';

const CAKE = { x: -1.45, z: 0.4 };
const LAMP = -0.45;
/** The hill goes up to this side, so the card stands high. */
const CARD = { x: 1.42, y: 1.42, z: 0.19, tilt: 0.03, colour: 0xfffaee };

/** A lamp that falls over and a broom that holds it. It was only for a few days, today is its birthday. */
export function createBroom({ broom: model }: Models): Extra {
  const card = createPlate(1.3, 0.62, BROOM, CARD.colour);
  card.position.set(CARD.x, CARD.y, CARD.z);
  card.rotation.z = CARD.tilt;
  // A sheet behind it, a part of the model, throws its shadow.
  card.castShadow = false;
  return {
    view: new Group().add(model.view, card),
    obstacles: [
      { ...CAKE, radius: 0.4 },
      { x: LAMP, z: 0, radius: 0.3 },
      { x: 0.3, z: 0, radius: 0.3 },
      { x: 0.85, z: 0.1, radius: 0.3 },
      { x: 1.55, z: 0.1, radius: 0.3 },
    ],
  };
}
