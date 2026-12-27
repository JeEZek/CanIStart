import { Group } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import type { Models } from '../../shared/model.ts';
import { createBody } from './body.ts';
import { createFamily } from './family.ts';
import { createFolds } from './folds.ts';
import { HOUSE } from './frame.ts';
import { type Facade, isRepaired } from './logic.ts';
import { createProps } from './prop.ts';
import { createRain } from './rain.ts';
import { createSky } from './sky.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

/** So far to the left that one sees the door beside it. */
export const SIGN_AT = { x: -4.2, z: 3, turn: 0.12 };
/** To the right of the windows, because somebody looks out of them. */
const NOTE_AT = { x: 3.7, y: 0.95, z: 2.1 };
const NOTE_SIZE = 1.35;
const NOTE_WAITS = 0.4;
/** Walls and roof go up so far when somebody is inside. */
const LIFTS = 2.4;
const LONG_AGO = -100;

interface FacadeView {
  readonly view: Group;
  draw(facade: Facade, depth: number, steps: number, share: number): void;
}

/** The front with everything behind it, its sign, and the note that opens when the house is whole. */
export function createFacadeView({ facade: model }: Models): FacadeView {
  const sky = createSky(model);
  const rain = createRain(model);
  const parts = [createBody(model), createFolds(model), sky, rain];
  const props = createProps(model);
  const family = createFamily(model);
  // The file also holds one drop and one puff. Only their copies are shown.
  for (const one of Object.values(model.parts(['drop', 'puff']))) one.removeFromParent();
  const house = new Group();
  house.position.set(HOUSE.x, 0, HOUSE.z);
  house.rotation.y = HOUSE.turn;
  house.add(model.view, rain.view, sky.smoke);
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_SIZE, NOTE_WAITS);
  note.view.position.set(NOTE_AT.x, NOTE_AT.y, NOTE_AT.z);
  const view = new Group();
  view.add(house, sign, note.view);

  const moment = {
    now: 0,
    since: 0,
    jumped: 0,
    folds: 0,
    dry: 0,
    depth: 0,
    lean: 0,
    raised: 0,
  };
  let jumpedAt = LONG_AGO;
  return {
    view,
    draw(facade, depth, steps, share) {
      const now = (steps + share) * STEP_SECONDS;
      if (facade.folds > moment.folds) jumpedAt = now;
      moment.now = now;
      moment.since = note.draw(isRepaired(facade), now);
      moment.jumped = now - jumpedAt;
      moment.folds = facade.folds;
      moment.dry = facade.dry;
      moment.depth = depth;
      moment.lean = facade.lean;
      moment.raised = facade.lift * LIFTS;
      for (const part of parts) part.draw(moment);
      props.draw(facade, depth, now);
      family.draw(facade, now, moment.since);
    },
  };
}
