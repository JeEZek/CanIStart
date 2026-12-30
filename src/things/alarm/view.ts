import { Group, Vector3 } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Land } from '../../core/walk.ts';
import { createNote, createSign } from '../../shared/board.ts';
import type { Models } from '../../shared/model.ts';
import { createBell } from './bell.ts';
import { createCrew } from './crew/crew.ts';
import type { Rescue } from './crew/rescue.ts';
import type { Dog } from './dog.ts';
import { isOut } from './fires.ts';
import { createFlames, PUFFS } from './flames.ts';
import { createHound, STROKES } from './hound.ts';
import { SIGN_AT } from './places.ts';
import { type Alarm, isRepaired } from './pulling.ts';
import { createRope } from './rope.ts';
import { AROUND } from './show.ts';
import { createSock } from './sock.ts';
import { drawJerk, drawRing } from './sound.ts';
import { fade } from './spring.ts';
import { dressAll } from './stuff.ts';
import { createSwarm, DROP, SMOKE } from './swarm.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';
import { createSteam } from './water/steam.ts';
import { createWater } from './water/water.ts';

/** So many short strokes show how loud the bell is. */
const DROPS = 14;
/** The note hangs on the left post, there it hides nobody who pulls. It opens a moment after the last fire is out. */
const NOTE_AT = { x: -1.95, y: 1.8, z: -1.2, size: 1.6, waits: 0.6, tilt: 0.05 };
/** After so many steps the dog has barked enough. */
const BARKS = 900;
const LONG_AGO = -100;
/** So far the mouth of the bell is below the point where it hangs. */
const MOUTH = 1.4;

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
  const drops = createSwarm(DROP, DROPS);
  const steam = createSteam();
  const bell = createBell(model);
  const rope = createRope(model);
  const sock = createSock(model);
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
  view.add(model.view, puffs.view, drops.view, water.view, steam.view, sign, note.view);

  const hanger = model.parts(['bell']).bell;
  const mouth = new Vector3();
  let strokes = 0;
  let struckAt = LONG_AGO;
  return {
    view,
    draw({ alarm, before, rescue, dog, far }: Scene, share: number) {
      const now = (alarm.steps + share) * STEP_SECONDS;
      const isDone = isRepaired(alarm);
      const since = isDone ? Math.max(0, rescue.steps - 1 + share) * STEP_SECONDS : 0;
      if (alarm.strokes !== strokes) {
        strokes = alarm.strokes;
        struckAt = now;
      }
      const struck = now - struckAt;
      const pulled = (alarm.sincePull + share) * STEP_SECONDS;

      puffs.clear();
      drops.clear();
      steam.clear();
      note.draw(isOut(rescue.aimed), now);
      bell.draw(alarm.bell, share, isDone, struck);
      sock.draw(alarm, share, now, since, fade(pulled));
      rope.draw(alarm.rope, share);
      crew.draw(before, rescue, share, now);
      flames.draw(puffs, rescue.aimed, now);
      water.view.visible = far < SEES.water;
      water.draw(before, rescue, share, now, far < SEES.grass);
      mouth.set(0, -MOUTH, 0).applyQuaternion(hanger.quaternion).add(hanger.position);
      if (isDone) drawRing(drops, struck, mouth);
      else drawJerk(drops, pulled, mouth);
      hound.draw(now, dog, puffs, rescue.steps > 0 && rescue.steps < BARKS);
      if (water.view.visible) steam.lay();
    },
  };
}
