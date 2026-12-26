import { Group, Object3D } from 'three/webgpu';
import { arc } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import type { Models } from '../../shared/model.ts';
import { type Car, isRepaired, isRound, poseOf } from './logic.ts';
import { takeOut } from './takeOut.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';
import { createWheels } from './wheels.ts';

const NOTE_SIZE = 1.9;
const CHIPS_SECONDS = 0.55;
const LONG_AGO = -100;
/** It turns around this height in the air, not around its wheels. */
const MIDDLE = 0.75;
/** The road is so much higher than the ground. */
const ROAD_HIGH = 0.055;
/** The mudguards need more room over a square wheel than over a round one, so the body comes down with every grind. */
const STANDS_HIGHER = [0.1, 0.075, 0.055, 0.035, 0.02, 0.01, 0];

interface CarView {
  readonly view: Group;
  draw(car: Car, steps: number, share: number): void;
}

/** A car on its short road, with its sign and the note that opens when it is repaired. */
export function createCarView({ car: model }: Models): CarView {
  const { car: whole, body } = model.parts(['car', 'body']);
  const { driverHead: head, lights } = model.parts(['driverHead', 'lights']);
  const bored = Object.values(model.parts(['driverBored', 'driverArmL', 'driverArmR']));
  const glad = Object.values(model.parts(['driverGlad', 'driverUpL', 'driverUpR']));
  const wheels = createWheels(model);
  whole.add(...wheels.views);
  const low = body.position.y;
  const chips = takeOut(model, 'chip', 8);
  chips.view.castShadow = false;
  const chip = new Object3D();
  // The smoke lies beside the car too, but the motor does not run yet.
  model.parts(['puff']).puff.removeFromParent();
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(-2, 0, -2);
  const note = createNote(NOTE, NOTE_SIZE);
  note.view.position.set(1.5, 2.2, -1.9);
  const view = new Group();
  view.add(model.view, chips.view, sign, note.view);

  let landedAt = LONG_AGO;
  let groundAt = LONG_AGO;
  let grinds = 0;
  let wasMoving = false;
  let chipsAt = 0;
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
        chipsAt = x;
      }
      const since = now - landedAt;
      const shake = Math.exp(-7 * since) * Math.sin(32 * since);
      const turned = tilt + shake * 0.13;
      whole.rotation.z = turned;
      // The zero point of the model is on the ground, but it turns around its middle.
      whole.position.set(
        x + Math.sin(turned) * MIDDLE,
        y + MIDDLE + ROAD_HIGH - Math.cos(turned) * MIDDLE,
        0,
      );
      body.scale.y = 1 - shake * 0.16;
      body.position.y = low + (STANDS_HIGHER[grinds] ?? 0);
      wheels.show(car.grinds, rolled);
      const isGlad = isRound(car);
      for (const one of bored) one.scale.setScalar(isGlad ? 0 : 1);
      for (const one of glad) one.scale.setScalar(isGlad ? 1 : 0);
      lights.scale.setScalar(isGlad ? 1 : 0);
      const leans = isGlad ? 0 : 0.24;
      head.rotation.set(leans * 0.616, 0, leans * -0.788);

      const flight = (now - groundAt) / CHIPS_SECONDS;
      chips.clear();
      if (flight < 1)
        for (let i = 0; i < 8; i++) {
          const side = i % 2 ? 1 : -1;
          chip.position.set(
            chipsAt + (i < 4 ? -0.8 : 0.8) + side * 0.4 * flight,
            0.1 + 0.9 * arc(flight),
            (i % 4 < 2 ? 0.7 : -0.7) * (1 + flight),
          );
          chip.rotation.set(flight * 9 + i, i, flight * 7);
          chip.updateMatrix();
          chips.add(chip.matrix);
        }

      note.draw(isRepaired(car), now);
    },
  };
}
