import { type Mesh, Vector3 } from 'three/webgpu';
import { arc } from '../../core/curves.ts';
import type { Alarm } from './logic.ts';
import { buildSock, SOCK_LONG } from './parts.ts';
import { PIVOT } from './places.ts';
import { SOCK } from './slip.ts';

const FLIGHT_SECONDS = 1.25;
const HIGH = 3;
const NEAR = 2.5;
const LANDS = new Vector3(2.4, SOCK_LONG, 2.2);

interface Sock {
  readonly view: Mesh;
  /** `angle` is how the bell hangs, `since` counts the seconds after the repair. */
  draw(alarm: Alarm, angle: number, since: number): void;
}

/** The sock slips out of the bell, flies in a high arc and lands on its sole. */
export function createSock(): Sock {
  const view = buildSock();
  const from = new Vector3();
  let turned = 0;
  let isFree = false;

  function hang({ slipped }: Alarm, angle: number) {
    const down = SOCK.tip - SOCK_LONG + slipped * SOCK.way;
    view.position.set(Math.sin(angle) * down, PIVOT.y - Math.cos(angle) * down, PIVOT.z);
    view.rotation.set(0, -0.25, angle);
  }

  function fly(since: number) {
    if (!isFree) {
      isFree = true;
      from.copy(view.position);
      turned = view.rotation.z;
    }
    const part = Math.min(1, since / FLIGHT_SECONDS);
    view.position.lerpVectors(from, LANDS, part);
    view.position.y += HIGH * arc(part);
    // Not through the bell, but around it.
    view.position.z += NEAR * arc(part);
    view.rotation.z = turned * (1 - part) - part * Math.PI * 2;
  }

  return {
    view,
    draw(alarm, angle, since) {
      if (since > 0) fly(since);
      else hang(alarm, angle);
    },
  };
}
