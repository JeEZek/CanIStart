import { Group, Vector3 } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import type { Models } from '../../shared/model.ts';
import { createBody } from './body.ts';
import { createCloud } from './cloud.ts';
import { createFamily } from './family.ts';
import { createFolds } from './folds.ts';
import { HOUSE } from './frame.ts';
import { dryOf, type Facade, isRepaired } from './logic.ts';
import { createLoop } from './loop.ts';
import { createProp } from './prop.ts';
import { createRain } from './rain.ts';
import { createSmoke } from './smoke.ts';
import type { Spring } from './spring.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

/** So far to the left that one sees the door beside it. */
export const SIGN_AT = { x: -4.2, z: 3, turn: 0.12 };
/** To the right of the windows, because somebody looks out of them. */
const NOTE_AT = { x: 3.7, y: 0.95, z: 2.1 };
const NOTE_SIZE = 1.35;
const NOTE_WAITS = 0.4;
/** Walls and roof go up so far when somebody is inside. */
const LIFTS = 2.4;
/** So far and so fast the edge trembles. */
const TREMBLES = { far: 0.022, haste: 70 };

const between = (from: Spring, to: Spring, share: number) => from.at + (to.at - from.at) * share;

interface FacadeView {
  readonly view: Group;
  draw(before: Facade, now: Facade, share: number): void;
}

/** The front with everything behind it, its sign, and the note that opens when the house is whole. */
export function createFacadeView({ facade: model }: Models): FacadeView {
  const smoke = createSmoke(model);
  const rain = createRain(model);
  const parts = [
    createBody(model),
    createFolds(model),
    createLoop(model),
    createProp(model),
    createFamily(model),
    createCloud(model),
    smoke,
    rain,
  ];
  // The file also holds one drop and one puff. Only their copies are shown.
  for (const one of Object.values(model.parts(['drop', 'puff']))) one.removeFromParent();
  const house = new Group();
  house.position.set(HOUSE.x, 0, HOUSE.z);
  house.rotation.y = HOUSE.turn;
  house.add(model.view, rain.view, smoke.view);
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_SIZE, NOTE_WAITS);
  note.view.position.set(NOTE_AT.x, NOTE_AT.y, NOTE_AT.z);
  const view = new Group();
  view.add(house, sign, note.view);
  house.updateMatrix();
  const toHouse = house.matrix.clone().invert();

  const moment = {
    now: 0,
    since: 0,
    jumped: 0,
    folds: 0,
    dry: 0,
    depth: 0,
    lean: 0,
    trembles: 0,
    end: new Vector3(),
    attention: 0,
    raised: 0,
  };
  return {
    view,
    draw(before, facade, share) {
      const { edge, loop, lean, folds, effort, attention, lift } = facade;
      const now = (facade.steps + share) * STEP_SECONDS;
      moment.now = now;
      moment.since = note.draw(isRepaired(facade), now);
      moment.jumped = (facade.calm + share) * STEP_SECONDS;
      moment.folds = folds;
      moment.dry = dryOf(facade);
      moment.trembles = Math.sin(now * TREMBLES.haste) * effort;
      moment.depth = between(before.edge, edge, share) + moment.trembles * TREMBLES.far;
      moment.lean = between(before.lean, lean, share);
      moment.end
        .set(
          between(before.loop.x, loop.x, share),
          between(before.loop.y, loop.y, share),
          between(before.loop.z, loop.z, share),
        )
        .applyMatrix4(toHouse);
      moment.attention = attention;
      moment.raised = lift * LIFTS;
      for (const part of parts) part.draw(moment);
    },
  };
}
