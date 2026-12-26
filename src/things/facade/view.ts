import { Group } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import { createGlass } from '../../shared/glass.ts';
import { pop } from '../../shared/pop.ts';
import { createBits } from './bits.ts';
import { createFamily } from './family.ts';
import { type Facade, FULL, foldsOf, HOUSE, isRepaired } from './logic.ts';
import { buildEdge, buildFolds, buildFront, buildRest, buildRoom } from './parts.ts';
import { createRain } from './rain.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

export const SIGN_AT = { x: -3.4, z: 3, turn: 0.12 };
const NOTE_AT = { x: 2.7, y: 0.95, z: 2.1 };
const NOTE_SIZE = 1.35;
const NOTE_WAITS = 0.4;
const REST_POPS = 0.6;
/** Walls and roof go up so far when somebody is inside. */
const LIFTS = 2.4;
const LONG_AGO = -100;
/** The orange edge breathes, because it wants to be touched. */
const BREATH = { speed: 4, deep: 0.1 };

interface FacadeView {
  readonly view: Group;
  /** `isHiding` says that the house stands between the visitor and the camera. */
  draw(facade: Facade, isHiding: boolean, depth: number, steps: number, share: number): void;
}

/** The front with everything behind it, its sign, and the note that opens when the house is whole. */
export function createFacadeView(): FacadeView {
  const front = buildFront();
  const folds = buildFolds();
  const edge = buildEdge();
  const rest = buildRest();
  const shell = new Group();
  shell.add(folds, edge, rest);
  const glass = createGlass();
  glass.add(front, folds, rest);
  const family = createFamily();
  const rain = createRain();
  const bits = createBits();
  const house = new Group();
  house.position.set(HOUSE.x, 0, HOUSE.z);
  house.rotation.y = HOUSE.turn;
  house.add(front, buildRoom(), shell, family.view, rain.view, bits.view);
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_SIZE, NOTE_WAITS);
  note.view.position.set(NOTE_AT.x, NOTE_AT.y, NOTE_AT.z);
  const view = new Group();
  view.add(house, sign, note.view);

  let jumpedAt = LONG_AGO;
  let folded = 0;
  let wasTouched = false;
  return {
    view,
    draw(facade, isHiding, depth, steps, share) {
      glass.draw(isHiding);
      const now = (steps + share) * STEP_SECONDS;
      const isDone = isRepaired(facade);
      const since = note.draw(isDone, now);
      const pulled = foldsOf(facade.depth);
      if (pulled > folded || facade.isTouched !== wasTouched) jumpedAt = now;
      folded = pulled;
      wasTouched = facade.isTouched;
      const time = now - jumpedAt;
      const shake = Math.exp(-6 * time) * Math.sin(28 * time) * (isDone ? 0.12 : 0.07);

      const breath = facade.isTouched ? 0 : (1 + Math.sin(now * BREATH.speed)) * BREATH.deep;
      front.rotation.x = -facade.lean;
      shell.rotation.x = -facade.lean;
      shell.position.y = facade.lift * LIFTS;
      shell.scale.set(1 + shake, 1 - shake, 1);
      folds.scale.z = (depth + breath) / FULL;
      edge.position.z = -depth - breath;
      edge.visible = !isDone;
      rest.scale.y = pop(since / REST_POPS);
      rest.visible = rest.scale.y > 0.05;

      family.draw(facade, now);
      rain.draw(facade, now, shell.position.y);
      bits.draw(facade, depth, now, shell.position.y);
    },
  };
}
