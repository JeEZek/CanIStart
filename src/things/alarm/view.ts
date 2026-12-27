import { Group, type InstancedMesh, Object3D } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import { repeat } from '../../shared/many.ts';
import type { Model, Models } from '../../shared/model.ts';
import { createBell, leanOf } from './bell.ts';
import { createBoxes } from './boxes.ts';
import { createCrew } from './crew.ts';
import { type Dog, heightOf } from './dog.ts';
import { createFire } from './fire.ts';
import { type Alarm, isRepaired } from './logic.ts';
import { buildDog } from './parts.ts';
import { BEDS, SIGN_AT } from './places.ts';
import { createRope } from './rope.ts';
import { show } from './show.ts';
import { createSock } from './sock.ts';
import { drawJerk, drawRing } from './sound.ts';
import { createSwarm, DROP, SMOKE } from './swarm.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

const MOST = { puffs: 12, drops: 40, boxes: 14 };
/** The note hangs on the left post, there it hides nobody who pulls. */
const NOTE_AT = { x: -2.1, y: 1.8, z: -1.2, size: 1.6, waits: 1.1 };
const LONG_AGO = -100;
/** The model has these parts as well, but their turn comes later. Most of them are still made of boxes. */
const NOT_YET = [
  'dog',
  ...[1, 2].flatMap((n) => [`man${n}`, `man${n}Helmet`, `hose${n}End`, `hose${n}Tail`]),
  ...[1, 2].flatMap((n) => [`quilt${n}`, `boots${n}`]),
  ...[0, 1, 2, 3].map((i) => `zed${i}`),
];

/** Trembles from 1 to 0, so many seconds after a blow. */
const fade = (age: number) => Math.exp(-6 * age) * Math.cos(24 * age);

interface AlarmView {
  readonly view: Group;
  draw(alarm: Alarm, dog: Dog, steps: number, share: number): void;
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
  for (const part of Object.values(model.parts(NOT_YET))) show(part, 0);
  const beds = layBeds(model);
  const puffs = createSwarm(SMOKE, MOST.puffs);
  const drops = createSwarm(DROP, MOST.drops);
  const bell = createBell(model);
  const rope = createRope(model);
  const sock = createSock(model);
  const crew = createCrew();
  const fire = createFire(model);
  const boxes = createBoxes(MOST.boxes);
  const dogView = buildDog();
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_AT.size, NOTE_AT.waits);
  note.view.position.set(NOTE_AT.x, NOTE_AT.y, NOTE_AT.z);
  note.view.rotation.z = 0.05;
  const view = new Group();
  view.add(model.view, beds, puffs.view, drops.view, crew.view, boxes.view, dogView);
  view.add(sign, note.view);

  let strokes = 0;
  let struckAt = LONG_AGO;
  return {
    view,
    draw(alarm, dog, steps, share) {
      const now = (steps + share) * STEP_SECONDS;
      const isDone = isRepaired(alarm);
      const since = note.draw(isDone, now);
      if (alarm.strokes !== strokes) {
        strokes = alarm.strokes;
        struckAt = now;
      }
      const struck = now - struckAt;
      const pulled = (alarm.sincePull + share) * STEP_SECONDS;
      const jerk = fade(pulled);
      const lean = leanOf(alarm, share);

      puffs.clear();
      drops.clear();
      boxes.clear();
      bell.draw(lean, isDone, struck);
      sock.draw(alarm, lean, now, since, jerk);
      rope.draw(alarm, lean, isDone ? 1 : 1 + Math.sin(now * 4) * 0.1);
      crew.draw(boxes, now, since, since > 0 ? 0 : Math.max(0, jerk) * alarm.shown);
      fire.draw(puffs, drops, now, since);
      if (isDone) drawRing(drops, struck, lean);
      else drawJerk(drops, pulled, lean);
      dogView.position.set(dog.x, heightOf(dog), dog.z);
      dogView.rotation.y = dog.turn;
    },
  };
}
