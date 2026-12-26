import { Group } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote } from '../../shared/board.ts';
import { type Facade, FULL, HOUSE, isRepaired } from './logic.ts';
import { buildEdge, buildFolds, buildFront, buildRoom } from './parts.ts';
import { NOTE } from './texts.ts';

const NOTE_AT = { x: 2.7, y: 0.95, z: 2.1 };
const NOTE_SIZE = 1.35;
const NOTE_WAITS = 0.4;

interface FacadeView {
  readonly view: Group;
  draw(facade: Facade, depth: number, steps: number, share: number): void;
}

/** The front with everything behind it, and the note that opens when the house is whole. */
export function createFacadeView(): FacadeView {
  const folds = buildFolds();
  const edge = buildEdge();
  const house = new Group();
  house.position.set(HOUSE.x, 0, HOUSE.z);
  house.rotation.y = HOUSE.turn;
  house.add(buildFront(), buildRoom(), folds, edge);
  const note = createNote(NOTE, NOTE_SIZE, NOTE_WAITS);
  note.view.position.set(NOTE_AT.x, NOTE_AT.y, NOTE_AT.z);
  const view = new Group();
  view.add(house, note.view);

  return {
    view,
    draw(facade, depth, steps, share) {
      const now = (steps + share) * STEP_SECONDS;
      const isDone = isRepaired(facade);
      note.draw(isDone, now);
      folds.scale.z = depth / FULL;
      edge.position.z = -depth;
      edge.visible = !isDone;
    },
  };
}
