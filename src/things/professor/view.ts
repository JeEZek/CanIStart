import { Group, Vector3 } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createPlate, createSign } from '../../shared/board.ts';
import { LIGHT_GREY } from '../../shared/colours.ts';
import { pop } from '../../shared/pop.ts';
import { buildCardboards } from './cardboard.ts';
import { type Cardboard, FALL_STEPS, isRepaired, LEAP } from './logic.ts';
import { buildBroom, buildLight, buildPedestal, PEDESTAL_HIGH, PILE_HIGH } from './parts.ts';
import { createPeople } from './people.ts';
import { BOOKS, SIGN_AT, TURN } from './spots.ts';
import { NOTE, PLATE, SIGN, SIGN_SMALL } from './texts.ts';

const NOTE_SIZE = 1.6;
const LYING = Math.PI / 2;
/** Where his lower edge stands on the pedestal, and where it lies behind it. */
const STANDS = { y: PEDESTAL_HIGH, z: 0.2 };
const LIES = { y: 0.16, z: -0.75 };
/** Seen from the turned pedestal: the brush of the broom and the height where it holds him up. */
const BROOM_FOOT = new Vector3(-1, 0, -2);
const HELD = { x: -0.55, high: 1.9 };
const BROOM_FLIGHT = { right: 2, up: 8, back: 5, gravity: 15, turn: 9, seconds: 1 };
const PLATE_HIGH = 0.44;
const PLATE_FRONT = 0.56;
const UP = new Vector3(0, 1, 0);

interface ProfessorView {
  readonly view: Group;
  draw(card: Cardboard, steps: number, share: number): void;
}

/** A famous professor made of cardboard, the broom behind him, and the small real one. */
export function createProfessorView(): ProfessorView {
  const cardboards = buildCardboards();
  const famous = new Group();
  famous.add(...cardboards);
  const broom = buildBroom();
  const plate = createPlate(3.3, PLATE_HIGH, PLATE, LIGHT_GREY);
  const turned = new Group();
  turned.rotation.y = TURN;
  turned.add(famous, broom, plate);
  const light = buildLight();
  light.position.y = PEDESTAL_HIGH;
  const people = createPeople();
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_SIZE);
  note.view.position.set(BOOKS.x, PILE_HIGH + NOTE_SIZE / 2, BOOKS.z);
  const view = new Group();
  view.add(buildPedestal(), turned, light, people.view, sign, note.view);
  const stick = new Vector3();

  /** Says how far he leans back. */
  function drawFamous(card: Cardboard, fallen: number, now: number, share: number): number {
    const part = Math.min(1, fallen / FALL_STEPS);
    const tremble = card.pushed > 1 ? Math.sin(now * 45) * 0.02 : Math.sin(now * 1.6) * 0.025;
    const lean = card.lean + card.speed * share * STEP_SECONDS + tremble;
    const bounce = 0.12 * arc(Math.min(1, Math.max(0, (fallen - FALL_STEPS) / 16)));
    const back = fallen > 0 ? card.lean + (LYING - card.lean) * part ** 2 - bounce : lean;
    const slide = smooth(part);
    famous.position.y = STANDS.y + (LIES.y - STANDS.y) * slide ** 2;
    famous.position.z = STANDS.z + (LIES.z - STANDS.z) * slide;
    famous.rotation.x = -back;
    cardboards.forEach((cardboard, i) => {
      cardboard.visible = i === Math.min(card.cracks, cardboards.length - 1);
    });
    return back;
  }

  /** It leans against his back until he falls, then it flies away. */
  function drawBroom(back: number, fallen: number): void {
    if (fallen === 0) {
      const high = STANDS.y + HELD.high * Math.cos(back);
      stick.set(HELD.x, high, STANDS.z - 0.2 - HELD.high * Math.sin(back)).sub(BROOM_FOOT);
      broom.position.copy(BROOM_FOOT);
      broom.quaternion.setFromUnitVectors(UP, stick.normalize());
      return;
    }
    const time = fallen * STEP_SECONDS;
    const { right, up, back: far, gravity, turn, seconds } = BROOM_FLIGHT;
    broom.visible = time < seconds;
    broom.position.set(
      BROOM_FOOT.x + right * time,
      up * time - (gravity * time * time) / 2,
      BROOM_FOOT.z - far * time,
    );
    broom.rotation.set(0.4, 0, -turn * time);
    broom.scale.setScalar(Math.min(1, Math.max(0, seconds - time) * 4));
  }

  /** The wrong name drops off the pedestal and lies on the ground. */
  function drawPlate(fallen: number): void {
    const part = smooth((fallen - LEAP.from) / 22);
    plate.position.set(0, 0.26 - 0.2 * part, PLATE_FRONT + 0.4 * part);
    plate.rotation.set(-1.45 * part, 0, 0.12 * part);
  }

  return {
    view,
    draw(card, steps, share) {
      const now = (steps + share) * STEP_SECONDS;
      const isFalling = card.fallen > 0 && !isRepaired(card);
      const fallen = card.fallen + (isFalling ? share : 0);
      const since = note.draw(isRepaired(card), now);
      drawBroom(drawFamous(card, fallen, now, share), fallen);
      drawPlate(fallen);
      people.draw(card, fallen, since, now);
      light.visible = since > 0;
      const open = pop(since / 0.5);
      light.scale.set(open, 1, open);
    },
  };
}
