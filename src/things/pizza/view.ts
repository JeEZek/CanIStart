import { Group, type Object3D, Vector3 } from 'three/webgpu';
import { arc } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import { createGlue } from './glue.ts';
import { createGuests, heave } from './guests.ts';
import { GUESTS, SIGN_AT, TOP } from './layout.ts';
import { BOTTLE_X, FALL_STEPS, isRepaired, type Pizza, stretch } from './logic.ts';
import { buildBottle, buildTable } from './parts.ts';
import { createSlices, type Moment } from './slices.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

const NOTE_SIZE = 1.5;
const NOTE_WAITS = 0.55;
/** The table follows him, but it stays near its place. */
const FOLLOWS = { part: 0.24, most: 0.75 };
const TILTS = 0.17;
const HOPS = { often: 15, high: 0.16 };
const FALLS_BACK = { fades: 4, often: 22, tilt: 0.16 };
const BOTTLE_STANDS = TOP + 0.12;
const BOTTLE_THICK = 0.45;
/** How far it turns while it rolls. In the end its label looks up to the camera. */
const BOTTLE_TURNS = 2.8;

function drawTable(table: Object3D, { pizza, at, now, since }: Moment) {
  if (since > 0) {
    const rest = Math.exp(-since * FALLS_BACK.fades);
    table.position.set(0, Math.abs(Math.sin(since * 12)) * 0.2 * rest, 0);
    table.rotation.set(Math.cos(since * FALLS_BACK.often) * FALLS_BACK.tilt * rest, 0, 0);
    return;
  }
  const pull = stretch(pizza);
  const away = Math.hypot(at.x, at.z) || 1;
  const toX = at.x / away;
  const toZ = at.z / away;
  const far = Math.min(FOLLOWS.most, pull * FOLLOWS.part);
  const effort = Math.min(1, pull);
  let tiltX = toZ * TILTS * effort + Math.sin(now * 38) * 0.05 * pizza.jolt;
  let tiltZ = -toX * TILTS * effort + Math.sin(now * 31) * 0.05 * pizza.jolt;
  for (let i = 0; i < GUESTS.length; i++) tiltZ += heave(i, now) * (i === 0 ? -0.05 : 0.03);
  tiltX -= heave(2, now) * 0.03;
  const hop = Math.abs(Math.sin(now * HOPS.often)) * HOPS.high * effort;
  table.position.set(toX * far, hop + pizza.jolt * 0.06, toZ * far);
  table.rotation.set(tiltX, 0, tiltZ);
}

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
export function createPizzaView(): PizzaView {
  const view = new Group();
  const table = buildTable();
  const bottle = buildBottle();
  const guests = createGuests();
  const slices = createSlices(table, guests.places, view);
  const glue = createGlue(table);
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_SIZE, NOTE_WAITS);
  note.view.position.set(0, 1.85, -0.2);
  view.add(table, bottle, guests.view, glue.view, sign, note.view);
  const at = new Vector3();

  return {
    view,
    draw(before, pizza, steps, share) {
      const now = (steps + share) * STEP_SECONDS;
      note.draw(isRepaired(pizza), now);
      at.copy(before.at).lerp(pizza.at, share);
      const since = isRepaired(pizza) ? (pizza.stepsFree + share) * STEP_SECONDS + 0.001 : 0;
      const moment: Moment = { pizza, at, now, since };
      drawTable(table, moment);
      table.updateMatrix();
      guests.draw(moment, table);
      slices.draw(moment);
      glue.draw(moment, slices.places);
      const z = before.bottle.z + (pizza.bottle.z - before.bottle.z) * share;
      drawBottle(bottle, table, z, moment);
    },
  };
}
