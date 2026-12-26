import { Group, type Object3D, Vector3 } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import { createGlue } from './glue.ts';
import { SIGN_AT } from './layout.ts';
import { isRepaired, type Pizza, stretch } from './logic.ts';
import { buildTable } from './parts.ts';
import { createSlices, type Moment } from './slices.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

const NOTE_SIZE = 1.5;
const NOTE_WAITS = 0.55;
/** The table follows him, but it stays near its place. */
const FOLLOWS = { part: 0.24, most: 0.75 };
const TILTS = 0.17;
const HOPS = { often: 15, high: 0.16 };
const FALLS_BACK = { fades: 4, often: 22, tilt: 0.16 };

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
  const tiltX = toZ * TILTS * effort + Math.sin(now * 38) * 0.05 * pizza.jolt;
  const tiltZ = -toX * TILTS * effort + Math.sin(now * 31) * 0.05 * pizza.jolt;
  const hop = Math.abs(Math.sin(now * HOPS.often)) * HOPS.high * effort;
  table.position.set(toX * far, hop + pizza.jolt * 0.06, toZ * far);
  table.rotation.set(tiltX, 0, tiltZ);
}

interface PizzaView {
  readonly view: Group;
  draw(before: Pizza, pizza: Pizza, steps: number, share: number): void;
}

/** A pizza as large as a table, full of glue, with its sign and its note. */
export function createPizzaView(): PizzaView {
  const view = new Group();
  const table = buildTable();
  const slices = createSlices(table, view);
  const glue = createGlue(table);
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_SIZE, NOTE_WAITS);
  note.view.position.set(0, 1.85, -0.2);
  view.add(table, glue.view, sign, note.view);
  const at = new Vector3();

  return {
    view,
    draw(before, pizza, steps, share) {
      const now = (steps + share) * STEP_SECONDS;
      const since = note.draw(isRepaired(pizza), now);
      at.copy(before.at).lerp(pizza.at, share);
      const moment: Moment = { pizza, at, now, since };
      drawTable(table, moment);
      table.updateMatrix();
      slices.draw(moment);
      glue.draw(moment, slices.places);
    },
  };
}
