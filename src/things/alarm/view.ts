import { Group, Vector3 } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Land } from '../../core/walk.ts';
import { createNote, createSign } from '../../shared/board.ts';
import { hands } from '../../shared/hands.ts';
import type { Models } from '../../shared/model.ts';
import { createBell } from './bell.ts';
import { createClouds } from './clouds.ts';
import { createCrew } from './crew/crew.ts';
import type { Rescue } from './crew/rescue.ts';
import type { Dog } from './dog.ts';
import { isOut } from './fires.ts';
import { createFlames, PUFFS } from './flames.ts';
import { createHound, STROKES } from './hound.ts';
import { type Alarm, isRepaired } from './logic.ts';
import { SIGN_AT } from './places.ts';
import { createRings } from './rings.ts';
import { AROUND } from './show.ts';
import { createEscape, createLine } from './sock/escape.ts';
import { createKnittedSock } from './sock/knitted.ts';
import { MOUTH } from './sock/knots.ts';
import { layStuck } from './sock/stuck.ts';
import { dressAll } from './stuff.ts';
import { createSwarm, SMOKE } from './swarm.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';
import { createSteam } from './water/steam.ts';
import { createWater } from './water/water.ts';

/** The note hangs on the left post. It opens a moment after the last fire is out. */
const NOTE_AT = { x: -1.95, y: 1.8, z: -1.2, size: 1.6, waits: 0.6, tilt: 0.05 };
/** The more the sock has slipped, the longer and thinner it gets. In the air it takes so long until it is loose. */
const LONG = { first: 2.45, more: 0.22 };
const GETS_LOOSE = 0.2;
/** After so many steps the dog has barked enough. */
const BARKS = 900;

/** From farther away nobody sees what lies in the grass, or the water and its steam. */
const SEES = { grass: 30, water: 50 };

/** Everything that one sees. The rescue is shown between its last two steps. */
export interface Scene {
  readonly alarm: Alarm;
  readonly before: Rescue;
  readonly rescue: Rescue;
  readonly dog: Dog;
  /** How far away he is. */
  readonly far: number;
}

/** A fire bell with a sock in it, two sleeping firemen, a house on fire and a worried dog. */
export function createAlarmView({ alarm: model }: Models, heightAt: Land['heightAt']) {
  dressAll(model.view);
  // The smoke of the house and the barks of the dog are one mesh.
  const puffs = createSwarm(SMOKE, PUFFS + STROKES);
  puffs.view.frustumCulled = true;
  puffs.view.boundingSphere = AROUND;
  const steam = createSteam();
  const clouds = createClouds(steam, heightAt);
  const bell = createBell(model);
  const rings = createRings();
  const sock = createKnittedSock();
  const line = createLine();
  const away = createEscape(heightAt);
  const crew = createCrew(model, heightAt);
  const flames = createFlames(model);
  const water = createWater(model, heightAt, crew.pipe, steam);
  const hound = createHound(model, heightAt);
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_AT.size, NOTE_AT.waits);
  note.view.position.set(NOTE_AT.x, NOTE_AT.y, NOTE_AT.z);
  note.view.rotation.z = NOTE_AT.tilt;
  const view = new Group();
  view.add(model.view, sock.mesh, puffs.view, rings.view, water.view, steam.view, sign, note.view);

  const { bell: hanger } = model.parts(['bell']);
  const mouth = new Vector3();
  const held = new Vector3();
  return {
    view,
    draw({ alarm, before, rescue, dog, far }: Scene, share: number) {
      const steps = alarm.steps + share;
      const now = steps * STEP_SECONDS;
      const since = isRepaired(alarm) ? (alarm.outFor - 1 + share) * STEP_SECONDS : 0;
      const [stroke] = alarm.strokes;
      const struck = stroke ? (steps - stroke.at) * STEP_SECONDS : 0;
      puffs.clear();
      steam.clear();
      note.draw(isOut(rescue.aimed), now);
      bell.draw(alarm.bell, share, isRepaired(alarm), struck);
      hanger.updateMatrix();
      mouth.set(0, -MOUTH, 0).applyMatrix4(hanger.matrix);
      rings.draw(alarm.strokes, steps, mouth);
      crew.draw(before, rescue, share, now);
      flames.draw(puffs, rescue.aimed, now);
      water.view.visible = far < SEES.water;
      water.draw(before, rescue, share, now, far < SEES.grass);
      hound.draw(now, dog, puffs, rescue.steps > 0 && rescue.steps < BARKS);
      if (isRepaired(alarm)) away.draw(line, since, crew.head, crew.hand);
      else layStuck(line, alarm, share, hanger.matrix, view.worldToLocal(held.copy(hands)));
      sock.mesh.visible = far < SEES.grass || !isRepaired(alarm);
      const slipped = isRepaired(alarm) ? 0 : alarm.slip.at;
      sock.draw(line, LONG.first + LONG.more * slipped, smooth(since / GETS_LOOSE));
      clouds.draw(alarm, rescue.men[1], share, since, mouth);
      if (water.view.visible) steam.lay();
    },
  };
}
