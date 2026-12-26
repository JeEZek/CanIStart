import { Group } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote } from '../../shared/board.ts';
import { type Alarm, isRepaired } from './logic.ts';
import { buildBell, buildStill } from './parts.ts';
import { PIVOT } from './places.ts';
import { createSock } from './sock.ts';
import { NOTE } from './texts.ts';

const NOTE_SIZE = 1.4;
const NOTE_WAITS = 1.1;

interface AlarmView {
  readonly view: Group;
  draw(alarm: Alarm, steps: number, share: number): void;
}

/** A fire bell with a sock in it, and the note that opens when the sock is out. */
export function createAlarmView(): AlarmView {
  const bell = buildBell();
  bell.position.set(0, PIVOT.y, PIVOT.z);
  const sock = createSock();
  const note = createNote(NOTE, NOTE_SIZE, NOTE_WAITS);
  note.view.position.set(-1.6, 0.8, 2.2);
  note.view.rotation.x = -0.15;
  const view = new Group();
  view.add(buildStill(), bell, sock.view, note.view);

  return {
    view,
    draw(alarm, steps, share) {
      const now = (steps + share) * STEP_SECONDS;
      const since = note.draw(isRepaired(alarm), now);
      const angle = alarm.angle + alarm.speed * share * STEP_SECONDS;
      bell.rotation.z = angle;
      sock.draw(alarm, angle, since);
    },
  };
}
