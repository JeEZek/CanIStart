import { Group, Vector3 } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import { SIGN_AT } from './layout.ts';
import { isRepaired, type Pizza } from './logic.ts';
import { buildTable } from './parts.ts';
import { createSlices } from './slices.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

const NOTE_SIZE = 1.5;
const NOTE_WAITS = 0.55;

interface PizzaView {
  readonly view: Group;
  draw(before: Pizza, pizza: Pizza, steps: number, share: number): void;
}

/** A pizza as large as a table, full of glue, with its sign and its note. */
export function createPizzaView(): PizzaView {
  const view = new Group();
  const slices = createSlices(view);
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_SIZE, NOTE_WAITS);
  note.view.position.set(0, 1.85, -0.2);
  view.add(buildTable(), sign, note.view);
  const at = new Vector3();

  return {
    view,
    draw(before, pizza, steps, share) {
      const now = (steps + share) * STEP_SECONDS;
      const since = note.draw(isRepaired(pizza), now);
      at.copy(before.at).lerp(pizza.at, share);
      slices.draw({ pizza, at, now, since });
    },
  };
}
