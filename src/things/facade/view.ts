import { Group } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import { pop } from '../../shared/pop.ts';
import { createBits } from './bits.ts';
import { createFamily } from './family.ts';
import { type Facade, FULL, HOUSE, isRepaired } from './logic.ts';
import { buildEdge, buildFolds, buildFront, buildRest, buildRoom } from './parts.ts';
import { createRain } from './rain.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

export const SIGN_AT = { x: -3.4, z: 3, turn: 0.12 };
const NOTE_AT = { x: 2.7, y: 0.95, z: 2.1 };
const NOTE_SIZE = 1.35;
const NOTE_WAITS = 0.4;
const REST_POPS = 0.6;

interface FacadeView {
  readonly view: Group;
  draw(facade: Facade, depth: number, steps: number, share: number): void;
}

/** The front with everything behind it, its sign, and the note that opens when the house is whole. */
export function createFacadeView(): FacadeView {
  const folds = buildFolds();
  const edge = buildEdge();
  const rest = buildRest();
  const family = createFamily();
  const rain = createRain();
  const bits = createBits();
  const house = new Group();
  house.position.set(HOUSE.x, 0, HOUSE.z);
  house.rotation.y = HOUSE.turn;
  house.add(buildFront(), buildRoom(), folds, edge, rest);
  house.add(family.view, rain.view, bits.view);
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_SIZE, NOTE_WAITS);
  note.view.position.set(NOTE_AT.x, NOTE_AT.y, NOTE_AT.z);
  const view = new Group();
  view.add(house, sign, note.view);

  return {
    view,
    draw(facade, depth, steps, share) {
      const now = (steps + share) * STEP_SECONDS;
      const isDone = isRepaired(facade);
      const since = note.draw(isDone, now);
      folds.scale.z = depth / FULL;
      edge.position.z = -depth;
      edge.visible = !isDone;
      rest.scale.y = pop(since / REST_POPS);
      rest.visible = rest.scale.y > 0.05;
      family.draw(facade, now);
      rain.draw(facade, now);
      bits.draw(facade, now);
    },
  };
}
