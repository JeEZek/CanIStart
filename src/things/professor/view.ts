import { Bone, Group } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import type { Models } from '../../shared/model.ts';
import { createBeam } from './beam.ts';
import { createBits } from './bits.ts';
import { createDust } from './dust.ts';
import { createFamous } from './famous.ts';
import { createFlowers } from './flowers.ts';
import { createHat } from './hat.ts';
import { buildPaperFace, buildTornFace } from './hole.ts';
import { type Cardboard, isRepaired } from './logic.ts';
import { FACE } from './outline.ts';
import { createPeople } from './people.ts';
import { joinPieces } from './pieces.ts';
import { BOOKS, PEDESTAL_HIGH, PILE_HIGH, SIGN_AT, TURN } from './places.ts';
import { buildPaperSign, createBrassPlate } from './plates.ts';
import { createRealOne } from './realOne.ts';
import { createShade } from './shade.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';
import { SLAM } from './wayDown.ts';

const NOTE_SIZE = 1.6;
/** Where the brass plate sits on the pedestal, and where it lies on the ground after it has leapt off, beside the board. */
const PLATE = { y: 0.34, z: 0.48 };
const LIES = { x: 2.45, y: 0.06, z: 1.35, back: -1.45, turn: 0.2 };
const LEAPS = { steps: 28, high: 0.7 };

interface ProfessorView {
  readonly view: Group;
  step(card: Cardboard): void;
  /** `isClose` says that somebody is near enough to see the smallest things. */
  draw(card: Cardboard, share: number, isClose: boolean): void;
}

/** A famous professor who is only a photo board, the broom behind him, and the small real one. */
export function createProfessorView({ professor: model }: Models): ProfessorView {
  const { stage, card, sign: hand } = model.parts(['stage', 'card', 'sign']);
  const plate = createBrassPlate();
  stage.rotation.y = TURN;
  stage.add(plate);
  const famous = createFamous(model);
  const people = createPeople(model);
  const { shape, paint } = buildPaperSign();
  const plea = { shape, bone: new Bone() };
  const face = { shape: buildPaperFace(), bone: new Bone() };
  const torn = { shape: buildTornFace(), bone: new Bone() };
  hand.add(plea.bone);
  card.add(face.bone, torn.bone);
  for (const { bone } of [face, torn]) bone.position.set(FACE.across, FACE.up, 0);
  const hat = createHat(model);
  const pieces = joinPieces([plea, face, torn, hat], torn, paint);
  const bits = createBits();
  const realOne = createRealOne(model, model.view);
  const flowers = createFlowers(model, people.fans);
  const shade = createShade();
  const dust = createDust();
  const beam = createBeam();
  beam.view.position.y = PEDESTAL_HIGH;
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_SIZE);
  note.view.position.set(BOOKS.x, PILE_HIGH + NOTE_SIZE / 2, BOOKS.z);

  /** When the board hits the ground the wrong name leaps off the pedestal. */
  function drawPlate(fallen: number, isClose: boolean): void {
    const part = Math.min(1, Math.max(0, (fallen - SLAM) / LEAPS.steps));
    plate.visible = isClose || part < 1;
    plate.position.set(
      LIES.x * part,
      PLATE.y + (LIES.y - PLATE.y) * part + LEAPS.high * arc(part),
      PLATE.z + (LIES.z - PLATE.z) * part,
    );
    plate.rotation.set(LIES.back * part, 0, (LIES.turn + Math.PI * 2) * smooth(part));
  }

  /** The head tears the paper face, and bits of it fly around. */
  function drawFace(burst: number, fallen: number, isClose: boolean): void {
    face.bone.scale.setScalar(burst ? 0 : 1);
    torn.bone.scale.setScalar(burst ? 1 : 0);
    // Only the torn paper stands up so far that one sees its shadow.
    pieces.castShadow = burst > 0 && isClose;
    bits.draw(burst && (fallen - burst) * STEP_SECONDS);
  }

  const view = new Group().add(model.view, pieces, bits.view, shade.view, dust.view, beam.view);
  view.add(sign, note.view);
  return {
    view,
    step(state) {
      famous.step(state);
      people.step(state);
    },
    draw(state, share, isClose) {
      const now = (state.steps + share) * STEP_SECONDS;
      const fallen = state.fallen && state.fallen + share;
      const since = note.draw(isRepaired(state), now);
      famous.draw(state, fallen, now, share, isClose);
      drawFace(state.burst, fallen, isClose);
      drawPlate(fallen, isClose);
      hat.draw(fallen);
      realOne.draw(fallen, since, now, state.thrill);
      people.draw(state, fallen, since, now);
      flowers.draw(fallen, since, now);
      shade.draw(state, fallen, isClose);
      dust.draw(fallen);
      beam.draw(since);
    },
  };
}
