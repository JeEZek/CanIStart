import { Group, Vector3 } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createSign } from '../../shared/board.ts';
import { SIGN_AT } from './layout.ts';
import type { Pizza } from './logic.ts';
import { buildTable } from './parts.ts';
import { createSlices } from './slices.ts';
import { SIGN, SIGN_SMALL } from './texts.ts';

interface PizzaView {
  readonly view: Group;
  draw(before: Pizza, pizza: Pizza, steps: number, share: number): void;
}

/** A pizza as large as a table, full of glue, with its sign. */
export function createPizzaView(): PizzaView {
  const view = new Group();
  const slices = createSlices(view);
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  view.add(buildTable(), sign);
  const at = new Vector3();

  return {
    view,
    draw(before, pizza, steps, share) {
      at.copy(before.at).lerp(pizza.at, share);
      slices.draw({ pizza, at, now: (steps + share) * STEP_SECONDS });
    },
  };
}
