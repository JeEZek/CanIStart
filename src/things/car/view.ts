import { Group } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import type { Models } from '../../shared/model.ts';
import { type Car, isRepaired, isRound, poseOf } from './logic.ts';
import { createRubber } from './rubber.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';
import { createWheels } from './wheels.ts';

const NOTE_SIZE = 1.9;
const LONG_AGO = -100;
/** It turns around this height in the air, not around its wheels. */
const MIDDLE = 0.75;
/** The road is so much higher than the ground. */
const ROAD_HIGH = 0.055;
/** The mudguards need more room over a square wheel than over a round one, so the body comes down with every grind. */
const STANDS_HIGHER = [0.1, 0.075, 0.055, 0.035, 0.02, 0.01, 0];
const SHAKES = { seconds: 0.14, pace: 32, tilts: 0.13, squeezes: 0.16 };

interface CarView {
  readonly view: Group;
  draw(car: Car, steps: number, share: number): void;
}

/** A tin car on its short road, with its driver, its sign and the note that opens when it is repaired. */
export function createCarView({ car: model }: Models): CarView {
  const { car: whole, body } = model.parts(['car', 'body']);
  const { driverHead: head, lights } = model.parts(['driverHead', 'lights']);
  const bored = Object.values(model.parts(['driverBored', 'driverArmL', 'driverArmR']));
  const glad = Object.values(model.parts(['driverGlad', 'driverUpL', 'driverUpR']));
  const wheels = createWheels(model);
  whole.add(...wheels.views);
  const rubber = createRubber(model);
  // The smoke lies beside the car too, but the motor does not run yet.
  model.parts(['puff']).puff.removeFromParent();
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(-2, 0, -2);
  const note = createNote(NOTE, NOTE_SIZE);
  note.view.position.set(1.5, 2.2, -1.9);
  const low = body.position.y;

  let landedAt = LONG_AGO;
  let grinds = 0;
  let wasMoving = false;

  /** Notices what has happened since the last picture. */
  function notice(car: Car, x: number, now: number): void {
    const isMoving = car.move !== null;
    if (wasMoving && !isMoving) landedAt = now;
    wasMoving = isMoving;
    if (car.grinds === grinds) return;
    grinds = car.grinds;
    landedAt = now;
    rubber.burst(x, now);
  }

  return {
    view: new Group().add(model.view, rubber.view, sign, note.view),
    draw(car, steps, share) {
      const now = (steps + share) * STEP_SECONDS;
      const { x, y, tilt, rolled } = poseOf(car, share);
      notice(car, x, now);

      const since = (now - landedAt) / SHAKES.seconds;
      const shake = Math.exp(-since) * Math.sin(since * SHAKES.seconds * SHAKES.pace);
      const turned = tilt + shake * SHAKES.tilts;
      whole.rotation.z = turned;
      // The zero point of the model is on the ground, but it turns around its middle.
      whole.position.x = x + Math.sin(turned) * MIDDLE;
      whole.position.y = y + ROAD_HIGH + (1 - Math.cos(turned)) * MIDDLE;
      body.scale.y = 1 - shake * SHAKES.squeezes;
      body.position.y = low + (STANDS_HIGHER[car.grinds] ?? 0);
      wheels.show(car.grinds, rolled);

      const isGlad = isRound(car);
      for (const one of bored) one.scale.setScalar(isGlad ? 0 : 1);
      for (const one of glad) one.scale.setScalar(isGlad ? 1 : 0);
      lights.scale.setScalar(isGlad ? 1 : 0);
      const leans = isGlad ? 0 : 0.24;
      head.rotation.set(leans * 0.616, 0, leans * -0.788);

      rubber.draw(now);
      note.draw(isRepaired(car), now);
    },
  };
}
