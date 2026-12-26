import { Group } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import { isRepaired, type Stairs } from './logic.ts';
import { buildHouse, buildStairs } from './parts.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';
import { DOOR_WALL, HOUSE, spotAt } from './track.ts';

export const SIGN_AT = { x: 4.3, z: -0.6, turn: -0.2 };
/** In front of the blank wall, where the stairs stood. */
const NOTE_AT = { x: -1.75, y: 1.6, z: 0.15 };
const NOTE_SIZE = 1.4;

interface StairsView {
  readonly view: Group;
  draw(stairs: Stairs, steps: number, share: number): void;
}

/** A house with a door that nobody reaches, the stairs, the sign and the note. */
export function createStairsView(): StairsView {
  const house = buildHouse();
  house.position.set(HOUSE.x, 0, HOUSE.z);
  house.rotation.y = DOOR_WALL;
  const body = buildStairs();
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_SIZE);
  note.view.position.set(NOTE_AT.x, NOTE_AT.y, NOTE_AT.z);
  const view = new Group();
  view.add(house, body, sign, note.view);

  return {
    view,
    draw(stairs, steps, share) {
      const spot = spotAt(stairs.way - stairs.moved * (1 - share));
      body.position.set(spot.x, 0, spot.z);
      body.rotation.y = spot.turn;
      note.draw(isRepaired(stairs), (steps + share) * STEP_SECONDS);
    },
  };
}
