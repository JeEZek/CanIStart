import { Group } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import { type Alarm, isRepaired } from './logic.ts';
import { buildBell, buildStill } from './parts.ts';
import { PIVOT, SIGN_AT } from './places.ts';
import { createRope } from './rope.ts';
import { createSock } from './sock.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

const NOTE_SIZE = 1.4;
const NOTE_WAITS = 1.1;
/** The heavy bell swings less than the rope. */
const HEAVY = 0.75;

interface AlarmView {
  readonly view: Group;
  draw(alarm: Alarm, steps: number, share: number): void;
}

/** A fire bell with a sock in it, its sign, and the note that opens when the sock is out. */
export function createAlarmView(): AlarmView {
  const bell = buildBell();
  bell.position.set(0, PIVOT.y, PIVOT.z);
  const rope = createRope();
  const sock = createSock();
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_SIZE, NOTE_WAITS);
  note.view.position.set(-1.6, 0.8, 2.2);
  note.view.rotation.x = -0.15;
  const view = new Group();
  view.add(buildStill(), bell, rope.view, sock.view, sign, note.view);

  return {
    view,
    draw(alarm, steps, share) {
      const now = (steps + share) * STEP_SECONDS;
      const isDone = isRepaired(alarm);
      const since = note.draw(isDone, now);
      const angle = (alarm.angle + alarm.speed * share * STEP_SECONDS) * HEAVY;
      bell.rotation.z = angle;
      sock.draw(alarm, angle, since);
      rope.draw(alarm, angle, isDone ? 1 : 1 + Math.sin(now * 4) * 0.12);
    },
  };
}
