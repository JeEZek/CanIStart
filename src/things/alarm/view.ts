import { Group } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import { createBoxes } from './boxes.ts';
import { createCrew } from './crew.ts';
import { type Dog, heightOf } from './dog.ts';
import { drawFire } from './fire.ts';
import { drawJerk } from './jerk.ts';
import { type Alarm, isRepaired } from './logic.ts';
import { buildBell, buildDog, buildStill } from './parts.ts';
import { PIVOT, SIGN_AT } from './places.ts';
import { createRope } from './rope.ts';
import { createSock } from './sock.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

const MOST_BOXES = 90;
const NOTE_SIZE = 1.4;
const NOTE_WAITS = 1.1;
/** The heavy bell swings less than the rope. */
const HEAVY = 0.75;
const LONG_AGO = -100;

/** Trembles from 1 to 0, so many seconds after a blow. */
const fade = (age: number) => Math.exp(-6 * age) * Math.cos(24 * age);

interface AlarmView {
  readonly view: Group;
  draw(alarm: Alarm, dog: Dog, steps: number, share: number): void;
}

/** A fire bell with a sock in it, two sleeping firemen, a house on fire and a worried dog. */
export function createAlarmView(): AlarmView {
  const bell = buildBell();
  bell.position.set(0, PIVOT.y, PIVOT.z);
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
  view.add(buildStill(), bell, rope.view, sock.view, crew.view, boxes.view, dogView);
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
      const angle = (alarm.angle + alarm.speed * share * STEP_SECONDS) * HEAVY;

      bell.rotation.z = angle;
      sock.draw(alarm, angle, now, since, jerk);
      boxes.clear();
      rope.draw(boxes, alarm, angle, isDone ? 1 : 1 + Math.sin(now * 4) * 0.12);
      crew.draw(boxes, now, since, since > 0 ? 0 : Math.max(0, jerk) * alarm.shown);
      if (!isDone) drawJerk(boxes, pulled, angle);
      drawFire(boxes, { now, since, angle, rang: isDone ? struck : 1 });
      dogView.position.set(dog.x, heightOf(dog), dog.z);
      dogView.rotation.y = dog.turn;
    },
  };
}
