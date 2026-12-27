import { Group, Vector3 } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import type { Models } from '../../shared/model.ts';
import { createDriver } from './driver.ts';
import { type Car, isRepaired, isRound, poseOf } from './logic.ts';
import { createRubber } from './rubber.ts';
import { createSmoke } from './smoke.ts';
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
/** The steering wheel turns around its column, the faster the wheels turn the more. */
const COLUMN = new Vector3(0.55, 0.62, 0).normalize();
const STEERS = { pace: 13, perTurn: 0.12, most: 0.5 };
/** The motor runs as soon as the wheels are round. */
const MOTOR = { shivers: 0.005, pace: 55 };
/** The end of the exhaust pipe, seen from the middle of the car. */
const PIPE = new Vector3(1.5, 0.42, 0.3);
/** So many seconds after a tuft of smoke comes the next one. On its way the car leaves a whole trail behind. */
const SMOKES = { driving: 0.08, waiting: 0.7 };

interface CarView {
  readonly view: Group;
  draw(car: Car, steps: number, share: number): void;
}

/** A tin car on its short road, with its driver, its sign and the note that opens when it is repaired. */
export function createCarView({ car: model }: Models): CarView {
  const { car: whole, body, steering, lights } = model.parts(['car', 'body', 'steering', 'lights']);
  const wheels = createWheels(model);
  whole.add(...wheels.views);
  const driver = createDriver(model);
  const rubber = createRubber(model);
  const smoke = createSmoke(model);
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(-2, 0, -2);
  const note = createNote(NOTE, NOTE_SIZE);
  note.view.position.set(1.5, 2.2, -1.9);
  const low = body.position.y;
  const pipe = new Vector3();

  let landedAt = LONG_AGO;
  let roundAt: number | null = null;
  let puffedAt = LONG_AGO;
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
    if (isRound(car)) roundAt = now;
  }

  return {
    view: new Group().add(model.view, rubber.view, smoke.view, sign, note.view),
    draw(car, steps, share) {
      const now = (steps + share) * STEP_SECONDS;
      const { x, y, tilt, rolled } = poseOf(car, share);
      notice(car, x, now);
      const gladFor = roundAt === null ? -1 : now - roundAt;
      const motor = gladFor > 0 ? Math.sin(now * MOTOR.pace) * MOTOR.shivers : 0;

      const since = (now - landedAt) / SHAKES.seconds;
      const shake = Math.exp(-since) * Math.sin(since * SHAKES.seconds * SHAKES.pace);
      const turned = tilt + shake * SHAKES.tilts;
      whole.rotation.z = turned;
      // The zero point of the model is on the ground, but it turns around its middle.
      whole.position.x = x + Math.sin(turned) * MIDDLE;
      whole.position.y = y + ROAD_HIGH + (1 - Math.cos(turned)) * MIDDLE;
      body.scale.y = 1 - shake * SHAKES.squeezes;
      body.position.y = low + (STANDS_HIGHER[car.grinds] ?? 0) + motor;
      const steers = car.move
        ? STEERS.most
        : Math.min(STEERS.most, Math.abs(car.speed) * STEERS.perTurn);
      steering.quaternion.setFromAxisAngle(COLUMN, Math.sin(now * STEERS.pace) * steers);
      lights.scale.setScalar(gladFor > 0 ? 1 : 0);
      wheels.show(car.grinds, rolled);
      driver.draw(now, gladFor);

      if (gladFor > 0 && now - puffedAt > (car.move ? SMOKES.driving : SMOKES.waiting)) {
        whole.updateMatrix();
        smoke.puff(pipe.copy(PIPE).applyMatrix4(whole.matrix), now);
        puffedAt = now;
      }
      smoke.draw(now);
      rubber.draw(now);
      note.draw(isRepaired(car), now);
    },
  };
}
