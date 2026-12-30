import { Group, Vector3 } from 'three/webgpu';
import { closer, smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createPlate, createSign } from '../../shared/board.ts';
import type { Models } from '../../shared/model.ts';
import { createCart } from './cart.ts';
import { createCheer } from './cheer.ts';
import { createDust } from './dust.ts';
import { ROOF } from './floor.ts';
import { doorAt, type Friend, hatchAt } from './friend.ts';
import { createLady } from './lady.ts';
import { isRepaired, type Stairs } from './logic.ts';
import { createMan } from './man.ts';
import { SIGN_AT } from './obstacles.ts';
import { NOTE, ROOF_SIGN, SIGN, SIGN_SMALL } from './texts.ts';
import { DOOR_WALL } from './track.ts';
import { createTrail } from './trail.ts';

/** It unrolls when he stands up there, so from below nobody can read it. */
const ROOF_SIGN_AT = { x: 0.3, z: -1.98 };
const ROOF_SIGN_SIZE = [1.6, 0.66] as const;
/** At the corner, between the blank wall and the stairs. Farther to the left it would be outside of a narrow picture. */
const NOTE_AT = { x: -0.25, y: 1.55, z: 0.5 };
const NOTE_SIZE = 1.4;
/** First everybody looks where he lands. */
const NOTE_WAITS = 0.85;
const DOOR_OPEN = 2.1;
/** The mat hangs in the air until there is something below it. */
const MAT_LIES = 1.45;
const HATCH_OPEN = 1.9;
/** It has both arms up too. While the man calls for help it waves with him, later there is only the wind. */
const CACTUS = { waves: 0.08, wind: 0.012, pace: 6.5 };
/** Along the wall with the door. The mat and the hatch turn around lines that run like this. */
const ALONG = new Vector3(Math.cos(DOOR_WALL), 0, -Math.sin(DOOR_WALL));

interface Scene {
  /** One step ago. */
  readonly before: Stairs;
  readonly stairs: Stairs;
  readonly friend: Friend | null;
  readonly isOnRoof: boolean;
}

interface StairsView {
  readonly view: Group;
  /** Once per step, for what flies up in this moment. */
  step(before: Stairs, stairs: Stairs): void;
  draw(scene: Scene, share: number): void;
}

/** A house with a door that nobody reaches, the stairs, the man on the roof, the lady below, the sign and the note. */
export function createStairsView({ stairs: model }: Models): StairsView {
  const { house, door, mat, hatch, cactus } = model.parts([
    'house',
    'door',
    'mat',
    'hatch',
    'cactus',
  ]);
  const cart = createCart(model);
  const man = createMan(model);
  const lady = createLady(model);
  const cheer = createCheer(model);
  const dust = createDust();
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_SIZE, NOTE_WAITS);
  note.view.position.set(NOTE_AT.x, NOTE_AT.y, NOTE_AT.z);
  const roofSign = createPlate(...ROOF_SIGN_SIZE, ROOF_SIGN);
  roofSign.position.set(ROOF_SIGN_AT.x, ROOF + 0.03, ROOF_SIGN_AT.z);
  roofSign.rotation.x = -Math.PI / 2;
  roofSign.visible = false;
  let unrolled = 0;
  let hope = 0;
  const view = new Group();
  view.add(model.view, cheer.view, dust.view, sign, roofSign, note.view);

  return {
    view,
    step: createTrail(dust.puff),
    draw({ before, stairs, friend, isOnRoof }, share) {
      const now = (stairs.steps + share) * STEP_SECONDS;
      const since = note.draw(isRepaired(stairs), now);
      cart.draw(before, stairs, share);
      const { ride, roll } = stairs;
      hope = closer(hope, roll.speed > 0 || stairs.strain > 0.1 ? 1 : 0);
      man.draw(friend, since, now, { way: roll.way, hope, isAmazed: isOnRoof });
      lady.draw(man.at, since, now, hope, ride?.stage === 'sits' ? ride : null);
      cheer.draw(since);
      dust.draw(now);
      door.rotation.y = DOOR_OPEN * doorAt(since);
      mat.quaternion.setFromAxisAngle(ALONG, -MAT_LIES * doorAt(since));
      hatch.quaternion.setFromAxisAngle(ALONG, -HATCH_OPEN * hatchAt(since));
      const { waves, wind, pace } = CACTUS;
      cactus.rotation.z = Math.sin(now * pace) * (wind + (waves - wind) * (1 - smooth(since)));
      unrolled = closer(unrolled, isOnRoof ? 1 : 0);
      roofSign.visible = unrolled > 0.01;
      roofSign.scale.x = unrolled;
      const shock = since > 0 ? Math.sin(since * 30) * Math.exp(-6 * since) * 0.04 : 0;
      house.scale.set(1 - shock, 1 + shock, 1 - shock);
    },
  };
}
