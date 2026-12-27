import { Group } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import type { Models } from '../../shared/model.ts';
import { createBeam } from './beam.ts';
import { createFamous } from './famous.ts';
import { type Cardboard, isRepaired, LEAP } from './logic.ts';
import { createPeople } from './people.ts';
import { createBrassPlate, createPaperSign } from './plates.ts';
import { BOOKS, PEDESTAL_HIGH, PILE_HIGH, SIGN_AT, TURN } from './spots.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

const NOTE_SIZE = 1.6;
/** The file has these parts too, but boxes still stand in their places. */
const STILL_BOXES = [
  ...['fan0', 'fan1', 'fan2'],
  ...['flower0', 'flower1', 'flower2', 'flower3', 'flower4', 'flower5'],
];
/** Where the brass plate sits on the pedestal, and where it lies in the grass after it has dropped off. */
const PLATE = { y: 0.34, z: 0.48, steps: 22 };
const LIES = { y: 0.2, z: 1.1, back: -1.35, aside: 0.12 };

interface ProfessorView {
  readonly view: Group;
  step(card: Cardboard): void;
  draw(card: Cardboard, steps: number, share: number): void;
}

/** A famous professor made of cardboard, the broom behind him, and the small real one. */
export function createProfessorView({ professor: model }: Models): ProfessorView {
  for (const part of Object.values(model.parts(STILL_BOXES))) part.scale.setScalar(0);
  const { stage, sign: hand } = model.parts(['stage', 'sign']);
  const plate = createBrassPlate();
  stage.rotation.y = TURN;
  stage.add(plate);
  hand.add(createPaperSign());
  const famous = createFamous(model);
  const beam = createBeam();
  beam.view.position.y = PEDESTAL_HIGH;
  const people = createPeople(model);
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_SIZE);
  note.view.position.set(BOOKS.x, PILE_HIGH + NOTE_SIZE / 2, BOOKS.z);

  /** The wrong name drops off the pedestal. */
  function drawPlate(fallen: number): void {
    const part = smooth((fallen - LEAP.from) / PLATE.steps);
    plate.position.set(
      0,
      PLATE.y + (LIES.y - PLATE.y) * part ** 2,
      PLATE.z + (LIES.z - PLATE.z) * part,
    );
    plate.rotation.set(LIES.back * part, 0, LIES.aside * part);
  }

  return {
    view: new Group().add(model.view, people.view, beam.view, sign, note.view),
    step: famous.step,
    draw(card, steps, share) {
      const now = (steps + share) * STEP_SECONDS;
      const isFalling = card.fallen > 0 && !isRepaired(card);
      const fallen = card.fallen + (isFalling ? share : 0);
      const since = note.draw(isRepaired(card), now);
      famous.draw(card, fallen, now, share);
      drawPlate(fallen);
      people.draw(card, fallen, since, now);
      beam.draw(since);
    },
  };
}
