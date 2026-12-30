import { Group, Vector3 } from 'three/webgpu';
import type { Point } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import type { Model } from '../../shared/model.ts';
import { createBottle } from './bottle.ts';
import { createFurniture } from './furniture.ts';
import { createGlue } from './glue.ts';
import { createGuests } from './guests.ts';
import { NOTE_AT, SIGN_AT } from './layout.ts';
import { DRAGS, isRepaired, type Pizza } from './logic.ts';
import type { Moment } from './moment.ts';
import { createSlices } from './slices.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

const NOTE_WAITS = 0.55;
/** How soon everybody calms down after a jerk. */
const CALMS = 4.4;

/** The place of something between two steps. */
const between = (out: Vector3, old: Point, now: Point, share: number) =>
  out.copy(old).lerp(now, share);

interface PizzaView {
  readonly view: Group;
  draw(before: Pizza, pizza: Pizza, share: number): void;
}

/** A pizza as large as a table, full of glue, with its guests, its sign and its note. */
export function createPizzaView(model: Model): PizzaView {
  const furniture = createFurniture(model);
  const bottle = createBottle(model, furniture.table);
  const guests = createGuests(model);
  const slices = createSlices(model, furniture.table, guests.guests);
  const glue = createGlue(furniture.table, slices);
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_AT.size, NOTE_WAITS);
  note.view.position.set(NOTE_AT.x, NOTE_AT.y, NOTE_AT.z);
  const him = new Vector3();
  const crust = new Vector3();
  const pulled = new Vector3();
  const lean = new Vector3();

  return {
    view: new Group().add(model.view, glue.view, sign, note.view),
    draw(before, pizza, share) {
      const now = (pizza.steps + share) * STEP_SECONDS;
      const torn = (pizza.stepsTorn + share) * STEP_SECONDS;
      note.draw(isRepaired(pizza), now);
      between(pulled, before.table.at, pizza.table.at, share);
      const moment: Moment = {
        pizza,
        him: between(him, before.him, pizza.him, share),
        crust: between(crust, before.crust.at, pizza.crust.at, share),
        lean: between(lean, before.bottle.at, pizza.bottle.at, share),
        pulled,
        tight: Math.min(1, pulled.length() / DRAGS),
        now,
        torn,
        jolt: Math.exp(-torn * CALMS),
        since: isRepaired(pizza) ? torn + 0.001 : 0,
      };
      furniture.draw(moment);
      guests.draw(moment, furniture.table);
      slices.draw(moment);
      glue.draw(moment);
      bottle.draw(moment);
    },
  };
}
