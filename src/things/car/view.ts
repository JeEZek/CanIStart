import { Group } from 'three/webgpu';
import { arc } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { createNote, createSign } from '../../shared/board.ts';
import { DARK_GREY, GREY, INK, LIGHT_GREY, ORANGE, WHITE, YELLOW } from '../../shared/colours.ts';
import { type Car, isRepaired, poseOf, ROAD } from './logic.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';
import { createAxles } from './wheels.ts';

const NOTE_SIZE = 1.9;
const CHIPS_SECONDS = 0.55;
const LONG_AGO = -100;
/** It turns around this height in the air, not around its wheels. */
const MIDDLE = 0.75;

const createRoad = () =>
  buildBlocks([
    { size: [ROAD, 0.36, 2.3], at: [0, -0.3, 0], colour: DARK_GREY },
    ...[-4, -2, 0, 2, 4].map(
      (x): Block => ({ size: [0.9, 0.02, 0.12], at: [x, 0.06, 0], colour: WHITE }),
    ),
    { size: [0.2, 0.22, 2.3], at: [-ROAD / 2, 0, 0], colour: LIGHT_GREY },
    { size: [0.2, 0.22, 2.3], at: [ROAD / 2, 0, 0], colour: LIGHT_GREY },
  ]);

const createBody = () =>
  buildBlocks([
    { size: [2.6, 0.5, 1.1], at: [0, 0.42, 0], colour: LIGHT_GREY },
    { size: [1.3, 0.5, 1], at: [-0.2, 0.92, 0], colour: INK },
    { size: [1.4, 0.1, 1.1], at: [-0.2, 1.42, 0], colour: LIGHT_GREY },
    { size: [0.12, 0.5, 1.06], at: [-0.2, 0.92, 0], colour: LIGHT_GREY },
    { size: [0.1, 0.14, 1.16], at: [1.32, 0.42, 0], colour: GREY },
    { size: [0.1, 0.14, 1.16], at: [-1.32, 0.42, 0], colour: GREY },
    { size: [0.06, 0.18, 0.22], at: [1.31, 0.64, 0.36], colour: YELLOW },
    { size: [0.06, 0.18, 0.22], at: [1.31, 0.64, -0.36], colour: YELLOW },
  ]);

/** The corners that fly off, two at every wheel. */
const createChips = () =>
  buildBlocks(
    [-1, 1].flatMap((x) =>
      [-1, 1].flatMap((z): Block[] => [
        { size: [0.16, 0.16, 0.16], at: [x * 0.6, 0, z * 0.7], colour: ORANGE, turn: [1, 0, 1] },
        { size: [0.11, 0.11, 0.11], at: [x * 0.95, 0.2, z * 0.6], colour: ORANGE, turn: [0, 1, 1] },
      ]),
    ),
  );

interface CarView {
  readonly view: Group;
  draw(car: Car, steps: number, share: number): void;
}

/** A car on its short road, with its sign and the note that opens when it is repaired. */
export function createCarView(): CarView {
  const axles = createAxles();
  const body = createBody();
  const inside = new Group();
  inside.position.y = -MIDDLE;
  inside.add(body, ...axles.views);
  const whole = new Group();
  whole.add(inside);
  const chips = createChips();
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(-2, 0, -2);
  const note = createNote(NOTE, NOTE_SIZE);
  note.view.position.set(0.9, 2.2, -1.9);
  const view = new Group();
  view.add(createRoad(), whole, chips, sign, note.view);

  let landedAt = LONG_AGO;
  let groundAt = LONG_AGO;
  let grinds = 0;
  let wasMoving = false;
  return {
    view,
    draw(car, steps, share) {
      const now = (steps + share) * STEP_SECONDS;
      const { x, y, tilt, rolled } = poseOf(car, share);
      if (wasMoving && !car.move) landedAt = now;
      wasMoving = car.move !== null;
      if (car.grinds !== grinds) {
        grinds = car.grinds;
        groundAt = now;
        landedAt = now;
        chips.position.x = x;
      }
      const since = now - landedAt;
      const shake = Math.exp(-7 * since) * Math.sin(32 * since);
      whole.position.set(x, y + MIDDLE + 0.06, 0);
      whole.rotation.z = tilt + shake * 0.13;
      body.scale.y = 1 - shake * 0.16;
      axles.show(car.grinds, rolled);

      const flight = (now - groundAt) / CHIPS_SECONDS;
      chips.visible = flight < 1;
      chips.scale.setScalar(1 + flight * 1.3);
      chips.position.y = 0.1 + 0.9 * arc(flight);

      note.draw(isRepaired(car), now);
    },
  };
}
