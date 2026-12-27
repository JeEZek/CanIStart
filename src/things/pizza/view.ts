import { Group, type Object3D, Vector3 } from 'three/webgpu';
import { arc } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import type { Model } from '../../shared/model.ts';
import { createFurniture } from './furniture.ts';
import { createGlue } from './glue.ts';
import { createGuests } from './guests.ts';
import { SIGN_AT, SLICES, TOP } from './layout.ts';
import { BOTTLE_X, FALL_STEPS, isRepaired, type Pizza } from './logic.ts';
import type { Moment } from './moment.ts';
import { buildBottle } from './parts.ts';
import { createSlices } from './slices.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

const NOTE_SIZE = 1.5;
const NOTE_WAITS = 0.55;
/** The file has these parts too, but boxes still stand in their places. */
const STILL_BOXES = [
  ...['bottle', 'bin', 'orange', 'guest0', 'guest1', 'guest2'],
  ...Array.from({ length: SLICES }, (_, slice) => `slice${slice}`),
];
const BOTTLE_STANDS = TOP + 0.12;
const BOTTLE_THICK = 0.45;
/** How far it turns while it rolls. In the end its label looks up to the camera. */
const BOTTLE_TURNS = 2.8;

/** It stands on the table, then it tips over, falls down and rolls away. */
function drawBottle(bottle: Object3D, table: Object3D, z: number, { since, now, pizza }: Moment) {
  if (since === 0) {
    bottle.position.set(0, BOTTLE_STANDS, -0.1).applyMatrix4(table.matrix);
    bottle.quaternion.copy(table.quaternion);
    bottle.rotateZ(Math.sin(now * 34) * 0.08 * pizza.jolt);
    return;
  }
  const fallen = Math.min(1, since / (FALL_STEPS * STEP_SECONDS));
  bottle.position.set(
    BOTTLE_X.from * fallen,
    BOTTLE_STANDS + (BOTTLE_THICK - BOTTLE_STANDS) * fallen + arc(fallen) * 1.1,
    z * fallen,
  );
  bottle.rotation.set(z * fallen * BOTTLE_TURNS, 0, (-Math.PI / 2) * fallen);
}

interface PizzaView {
  readonly view: Group;
  draw(before: Pizza, pizza: Pizza, steps: number, share: number): void;
}

/** A pizza as large as a table, full of glue, with its guests, its sign and its note. */
export function createPizzaView(model: Model): PizzaView {
  for (const part of Object.values(model.parts(STILL_BOXES))) part.scale.setScalar(0);
  const view = new Group();
  const furniture = createFurniture(model);
  const bottle = buildBottle();
  const guests = createGuests();
  const slices = createSlices(furniture.table, guests.places, view);
  const glue = createGlue(furniture.table);
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_SIZE, NOTE_WAITS);
  note.view.position.set(0, 1.85, -0.2);
  view.add(model.view, bottle, guests.view, glue.view, sign, note.view);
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
      drawBottle(bottle, furniture.table, z, moment);
    },
  };
}
