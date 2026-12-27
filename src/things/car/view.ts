import { Group, Vector3 } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import type { Models } from '../../shared/model.ts';
import { createCord } from './cord.ts';
import { createDriver } from './driver.ts';
import { type Car, isRepaired, isRound } from './logic.ts';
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
/** The steering wheel turns around its column, the faster the wheels turn the more. */
const COLUMN = new Vector3(0.55, 0.62, 0).normalize();
const STEERS = { pace: 13, perTurn: 7, most: 0.5 };
/** Pulled hard, the car trembles. And as soon as the wheels are round, the motor runs. */
const TREMBLES = { from: 0.6, far: 0.012, pace: 71 };
const MOTOR = { shivers: 0.005, pace: 55 };
/** The end of the exhaust pipe seen from the middle of the car, and the bumper with the rope seen from its body. */
const PIPE = new Vector3(1.5, 0.42, 0.3);
const BUMPER = new Vector3(-1.5, 0.14, 0.3);
/** So many seconds after a tuft of smoke comes the next one. On its way the car leaves a whole trail behind. */
const SMOKES = { driving: 0.08, waiting: 0.7 };
/** He begins and ends his cheering in so many steps, and the body throws him so high when it springs back. */
const CHEERS_STEPS = 10;
const THROWS = 1.6;
/** So many seconds after it has come off the rope gets smaller, until it is gone. */
const ROPE_LIES = { until: 1.5, shrinks: 0.4 };

interface CarView {
  readonly view: Group;
  draw(before: Car, now: Car, share: number): void;
}

/** A tin car on its short road, with its driver, its rope, its sign and the note that opens when it is repaired. */
export function createCarView({ car: model }: Models): CarView {
  const { car: whole, body, steering, lights } = model.parts(['car', 'body', 'steering', 'lights']);
  const wheels = createWheels(model);
  whole.add(...wheels.views);
  const driver = createDriver(model);
  const cord = createCord();
  const rubber = createRubber(model);
  const smoke = createSmoke(model);
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(-2, 0, -2);
  const note = createNote(NOTE, NOTE_SIZE);
  note.view.position.set(1.05, 2.2, -1.9);
  const low = body.position.y;
  const spot = new Vector3();
  let puffedAt = LONG_AGO;
  let grinds = 0;

  /** The body leans on its springs, everything else follows the wheels. */
  function drawBody(before: Car, now: Car, seconds: number, share: number): void {
    const mix = (from: number, to: number) => from + (to - from) * share;
    const [from, to] = [before.cabin.leans, now.cabin.leans];
    // After a somersault it stands as before, so it takes the short way.
    const turned = now.tilt - before.tilt;
    const tilt = before.tilt + Math.atan2(Math.sin(turned), Math.cos(turned)) * share;
    whole.rotation.z = tilt;
    // The zero point of the model is on the ground, but it turns around its middle.
    whole.position.x = mix(before.x, now.x) + Math.sin(tilt) * MIDDLE;
    whole.position.y = mix(before.y, now.y) + ROAD_HIGH + (1 - Math.cos(tilt)) * MIDDLE;
    const strain = Math.max(0, Math.abs(now.tension) - TREMBLES.from);
    const motor = now.sinceRound > 0 ? Math.sin(seconds * MOTOR.pace) * MOTOR.shivers : 0;
    body.position.y = low + (STANDS_HIGHER[now.grinds] ?? 0) + motor;
    body.rotation.z = Math.sin(seconds * TREMBLES.pace) * strain * TREMBLES.far - mix(from.x, to.x);
    body.rotation.x = mix(from.z, to.z);
    body.scale.y = 1 + mix(from.y, to.y);
    whole.updateMatrix();
    body.updateMatrix();
  }

  return {
    view: new Group().add(model.view, cord.view, rubber.view, smoke.view, sign, note.view),
    draw(before, now, share) {
      const seconds = (before.steps + share) * STEP_SECONDS;
      const looseFor = now.sinceRound * STEP_SECONDS;
      const { cabin, rolled } = now;
      if (now.grinds !== grinds) {
        grinds = now.grinds;
        rubber.burst(now.x, seconds);
      }
      drawBody(before, now, seconds, share);

      const turned = rolled - before.rolled;
      const steers = Math.min(STEERS.most, Math.abs(turned) * STEERS.perTurn);
      steering.quaternion.setFromAxisAngle(COLUMN, Math.sin(seconds * STEERS.pace) * steers);
      lights.scale.setScalar(isRound(now) ? 1 : 0);
      wheels.show(now.grinds, before.rolled + turned * share);
      driver.draw(seconds, {
        awake: cabin.awake,
        glad: isRound(now) ? 1 : smooth(cabin.cheers / CHEERS_STEPS),
        thrown: Math.max(0, cabin.leans.y) * THROWS,
        look: cabin.look,
      });
      spot.copy(BUMPER).applyMatrix4(body.matrix).applyMatrix4(whole.matrix);
      const size = 1 - smooth((looseFor - ROPE_LIES.until) / ROPE_LIES.shrinks);
      cord.draw(now.rope, isRound(now) ? null : spot, size, share);

      if (isRound(now) && seconds - puffedAt > (now.ride ? SMOKES.driving : SMOKES.waiting)) {
        smoke.puff(spot.copy(PIPE).applyMatrix4(whole.matrix), seconds);
        puffedAt = seconds;
      }
      smoke.draw(seconds);
      rubber.draw(seconds);
      note.draw(isRepaired(now), seconds);
    },
  };
}
