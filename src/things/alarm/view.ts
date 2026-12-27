import { Group, type InstancedMesh, Object3D, Vector3 } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import { repeat } from '../../shared/many.ts';
import type { Model, Models } from '../../shared/model.ts';
import { createBell } from './bell.ts';
import { createCrew } from './crew.ts';
import type { Dog } from './dog.ts';
import { createFire } from './fire.ts';
import { createHound } from './hound.ts';
import { type Alarm, isRepaired } from './logic.ts';
import { BEDS, SIGN_AT } from './places.ts';
import { createRope } from './rope.ts';
import { createSock } from './sock.ts';
import { drawJerk, drawRing } from './sound.ts';
import { fade } from './spring.ts';
import { dressAll } from './stuff.ts';
import { createSwarm, DROP, SMOKE } from './swarm.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

const MOST = { puffs: 12, drops: 40 };
/** The note hangs on the left post, there it hides nobody who pulls. */
const NOTE_AT = { x: -1.95, y: 1.8, z: -1.2, size: 1.6, waits: 1.1 };
const LONG_AGO = -100;
/** After every pull the firemen open their eyes, for so many seconds, and then fall asleep again. */
const STARTLED = { from: 0.9, seconds: 0.5 };
/** So far the mouth of the bell is below the point where it hangs. */
const MOUTH = 1.4;

interface AlarmView {
  readonly view: Group;
  draw(alarm: Alarm, dog: Dog, share: number): void;
}

/** The bed is a mesh of its own, because it stands there twice. */
function layBeds(model: Model): InstancedMesh {
  const beds = repeat(model.mesh('bed'), BEDS.length);
  model.parts(['bed']).bed.removeFromParent();
  const place = new Object3D();
  BEDS.forEach(({ x, z, side }, i) => {
    place.position.set(x, 0, z);
    place.rotation.y = side < 0 ? 0 : Math.PI;
    place.updateMatrix();
    beds.setMatrixAt(i, place.matrix);
  });
  return beds;
}

/** A fire bell with a sock in it, two sleeping firemen, a house on fire and a worried dog. */
export function createAlarmView({ alarm: model }: Models): AlarmView {
  const beds = layBeds(model);
  const puffs = createSwarm(SMOKE, MOST.puffs);
  const drops = createSwarm(DROP, MOST.drops);
  dressAll(model.view);
  dressAll(beds);
  const bell = createBell(model);
  const rope = createRope(model);
  const sock = createSock(model);
  const crew = createCrew(model);
  const fire = createFire(model);
  const hound = createHound(model);
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_AT.size, NOTE_AT.waits);
  note.view.position.set(NOTE_AT.x, NOTE_AT.y, NOTE_AT.z);
  note.view.rotation.z = 0.05;
  const view = new Group();
  view.add(model.view, beds, puffs.view, drops.view, sign, note.view);

  const hanger = model.parts(['bell']).bell;
  const mouth = new Vector3();
  let strokes = 0;
  let struckAt = LONG_AGO;
  return {
    view,
    draw(alarm, dog, share) {
      const now = (alarm.steps + share) * STEP_SECONDS;
      const isDone = isRepaired(alarm);
      const since = note.draw(isDone, now);
      if (alarm.strokes !== strokes) {
        strokes = alarm.strokes;
        struckAt = now;
      }
      const struck = now - struckAt;
      const pulled = (alarm.sincePull + share) * STEP_SECONDS;
      const jerk = fade(pulled);

      puffs.clear();
      drops.clear();
      bell.draw(alarm.bell, share, isDone, struck);
      sock.draw(alarm, share, now, since, jerk);
      rope.draw(alarm.rope, share);
      const sleeps = smooth((pulled - STARTLED.from) / STARTLED.seconds);
      crew.draw(now, since, isDone ? 0 : Math.max(0, jerk) * alarm.slip.at, sleeps);
      fire.draw(puffs, drops, now, since);
      mouth.set(0, -MOUTH, 0).applyQuaternion(hanger.quaternion).add(hanger.position);
      if (isDone) drawRing(drops, struck, mouth);
      else drawJerk(drops, pulled, mouth);
      hound.draw(now, dog, sock.liftAt(dog, alarm, since));
    },
  };
}
