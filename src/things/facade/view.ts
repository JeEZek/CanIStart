import { Group } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import type { Models } from '../../shared/model.ts';
import { pop } from '../../shared/pop.ts';
import { createFamily } from './family.ts';
import { createFolds } from './folds.ts';
import { type Facade, foldsOf, HOUSE, isRepaired } from './logic.ts';
import { createProps } from './prop.ts';
import { createRain } from './rain.ts';
import { createSky } from './sky.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

/** So far to the left that one sees the door beside it. */
export const SIGN_AT = { x: -4.2, z: 3, turn: 0.12 };
const NOTE_AT = { x: 2.7, y: 0.95, z: 2.1 };
const NOTE_SIZE = 1.35;
const NOTE_WAITS = 0.4;
const POPS_SECONDS = 0.45;
const DOOR = { waits: 0.8, seconds: 0.4, opens: -1.9 };
/** Walls and roof go up so far when somebody is inside. */
const LIFTS = 2.4;
const LONG_AGO = -100;
/** The orange edge breathes, because it wants to be touched. */
const BREATH = { speed: 4, deep: 0.1 };
/** The model has these parts as well, but their turn comes later. Until then they are made of boxes. */
const NOT_YET = ['kid', 'mom', 'dad', 'chair0', 'chair1', 'chair2', 'umbrella0', 'umbrella1'];

interface FacadeView {
  readonly view: Group;
  draw(facade: Facade, depth: number, steps: number, share: number): void;
}

/** The front with everything behind it, its sign, and the note that opens when the house is whole. */
export function createFacadeView({ facade: model }: Models): FacadeView {
  for (const part of Object.values(model.parts(NOT_YET))) part.scale.setScalar(0);
  const { front, door, shell, edge, back } = model.parts([
    'front',
    'door',
    'shell',
    'edge',
    'back',
  ]);
  // They jump out of the walls when the house is whole, one after the other.
  const { window0, window1, chimney } = model.parts(['window0', 'window1', 'chimney']);
  const jumpers = [
    { part: window0, waits: 0.35 },
    { part: window1, waits: 0.5 },
    { part: chimney, waits: 0.7 },
  ];
  const folds = createFolds(model);
  const props = createProps(model);
  const family = createFamily();
  const sky = createSky(model);
  const rain = createRain(model);
  // The file also holds one drop and one puff. Only their copies are shown.
  for (const one of Object.values(model.parts(['drop', 'puff']))) one.removeFromParent();
  const house = new Group();
  house.position.set(HOUSE.x, 0, HOUSE.z);
  house.rotation.y = HOUSE.turn;
  house.add(model.view, family.view, rain.view, sky.smoke);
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
    draw(facade, depth, steps, share) {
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
      const raised = facade.lift * LIFTS;
      front.rotation.x = -facade.lean;
      shell.rotation.x = -facade.lean;
      shell.position.y = raised;
      shell.scale.set(1 + shake, 1 - shake, 1);
      folds.draw(depth + breath);
      edge.position.z = back.position.z = -depth - breath;
      edge.scale.setScalar(isDone ? 0 : 1);
      back.scale.setScalar(isDone ? 1 : 0);
      for (const { part, waits } of jumpers)
        part.scale.setScalar(pop((since - waits) / POPS_SECONDS));
      door.rotation.y = DOOR.opens * smooth((since - DOOR.waits) / DOOR.seconds);

      props.draw(facade, depth, now);
      family.draw(facade, now);
      sky.draw(depth, now, since, raised);
      rain.draw(facade, now, since, raised);
    },
  };
}
