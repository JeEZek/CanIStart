import { Group, Vector3 } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Pizza } from './logic.ts';
import { buildTable } from './parts.ts';
import { createSlices } from './slices.ts';

interface PizzaView {
  readonly view: Group;
  draw(before: Pizza, pizza: Pizza, steps: number, share: number): void;
}

/** A pizza as large as a table, full of glue. */
export function createPizzaView(): PizzaView {
  const view = new Group();
  const slices = createSlices(view);
  view.add(buildTable());
  const at = new Vector3();

  return {
    view,
    draw(before, pizza, steps, share) {
      at.copy(before.at).lerp(pizza.at, share);
      slices.draw({ pizza, at, now: (steps + share) * STEP_SECONDS });
    },
  };
}
