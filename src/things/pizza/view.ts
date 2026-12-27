import { Group, Vector3 } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import type { Model } from '../../shared/model.ts';
import { createBottle } from './bottle.ts';
import { createFurniture } from './furniture.ts';
import { createGlue } from './glue.ts';
import { createGuests } from './guests.ts';
import { SIGN_AT, SLICES } from './layout.ts';
import { isRepaired, type Pizza } from './logic.ts';
import type { Moment } from './moment.ts';
import { createSlices } from './slices.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

const NOTE_SIZE = 1.5;
const NOTE_WAITS = 0.55;
/** The file has these parts too, but boxes still stand in their places. */
const STILL_BOXES = [
  ...['orange', 'guest0', 'guest1', 'guest2'],
  ...Array.from({ length: SLICES }, (_, slice) => `slice${slice}`),
];

interface PizzaView {
  readonly view: Group;
  draw(before: Pizza, pizza: Pizza, steps: number, share: number): void;
}

/** A pizza as large as a table, full of glue, with its guests, its sign and its note. */
export function createPizzaView(model: Model): PizzaView {
  for (const part of Object.values(model.parts(STILL_BOXES))) part.scale.setScalar(0);
  const view = new Group();
  const furniture = createFurniture(model);
  const bottle = createBottle(model, furniture.table);
  const guests = createGuests();
  const slices = createSlices(furniture.table, guests.places, view);
  const glue = createGlue(furniture.table);
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_SIZE, NOTE_WAITS);
  note.view.position.set(0, 1.85, -0.2);
  view.add(model.view, guests.view, glue.view, sign, note.view);
  const at = new Vector3();

  return {
    view,
    draw(before, pizza, steps, share) {
      const now = (steps + share) * STEP_SECONDS;
      note.draw(isRepaired(pizza), now);
      at.copy(before.at).lerp(pizza.at, share);
      const since = isRepaired(pizza) ? (pizza.stepsFree + share) * STEP_SECONDS + 0.001 : 0;
      const moment: Moment = { pizza, at, now, since };
      furniture.draw(moment);
      guests.draw(moment, furniture.table);
      slices.draw(moment);
      glue.draw(moment, slices.places);
      const z = before.bottle.z + (pizza.bottle.z - before.bottle.z) * share;
      bottle.draw(z, moment);
    },
  };
}
