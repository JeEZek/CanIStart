import { Group, type InstancedMesh, Object3D } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import { repeat } from '../../shared/many.ts';
import type { Model, Models } from '../../shared/model.ts';
import { createBell, leanOf } from './bell.ts';
import { createBoxes } from './boxes.ts';
import { createCrew } from './crew.ts';
import { type Dog, heightOf } from './dog.ts';
import { drawFire } from './fire.ts';
import { drawJerk } from './jerk.ts';
import { type Alarm, isRepaired } from './logic.ts';
import { buildDog } from './parts.ts';
import { BEDS, SIGN_AT } from './places.ts';
import { createRope } from './rope.ts';
import { show } from './show.ts';
import { createSock } from './sock.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

const MOST_BOXES = 90;
const NOTE_SIZE = 1.4;
const NOTE_WAITS = 1.1;
const LONG_AGO = -100;
/** The model has these parts as well, but their turn comes later. Most of them are still made of boxes. */
const NOT_YET = [
  'rope',
  'handle',
  'sock',
  'dog',
  ...[1, 2].flatMap((n) => [`man${n}`, `man${n}Helmet`, `hose${n}End`, `hose${n}Tail`]),
  ...[1, 2].flatMap((n) => [`quilt${n}`, `boots${n}`]),
  ...[0, 1, 2, 3].map((i) => `zed${i}`),
  ...[0, 1, 2, 3, 4].map((i) => `flame${i}`),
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
  const bell = createBell(model);
  const rope = createRope();
  const sock = createSock();
  const crew = createCrew();
  const boxes = createBoxes(MOST_BOXES);
  const dogView = buildDog();
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_SIZE, NOTE_WAITS);
  note.view.position.set(-1.6, 0.8, 2.2);
  note.view.rotation.x = -0.15;
  const view = new Group();
  view.add(model.view, beds, rope.view, sock.view, crew.view, boxes.view, dogView);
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

      bell.draw(lean, isDone, struck);
      sock.draw(alarm, lean, now, since, jerk);
      boxes.clear();
      rope.draw(boxes, alarm, lean, isDone ? 1 : 1 + Math.sin(now * 4) * 0.12);
      crew.draw(boxes, now, since, since > 0 ? 0 : Math.max(0, jerk) * alarm.shown);
      if (!isDone) drawJerk(boxes, pulled, lean);
      drawFire(boxes, { now, since, angle: lean, rang: isDone ? struck : 1 });
      dogView.position.set(dog.x, heightOf(dog), dog.z);
      dogView.rotation.y = dog.turn;
    },
  };
}
