import { type Mesh, Vector3 } from 'three/webgpu';
import { arc } from '../../core/curves.ts';
import type { Alarm } from './logic.ts';
import { buildSock, SOCK_LONG } from './parts.ts';
import { PIVOT } from './places.ts';
import { SOCK } from './slip.ts';

const FLIGHT_SECONDS = 1.25;
const HIGH = 3;
const NEAR = 2.5;
const LANDS = new Vector3(3.2, SOCK_LONG, 1);

interface Sock {
  readonly view: Mesh;
  /** `since` counts the seconds after the repair. */
  draw(alarm: Alarm, since: number): void;
}

/** The sock slips out of the bell, flies in a high arc and lands on its sole. */
export function createSock(): Sock {
  const view = buildSock();
  const from = new Vector3();
  return {
    view,
    draw({ slipped }, since) {
      const down = SOCK.tip - SOCK_LONG + slipped * SOCK.way;
      const part = Math.min(1, since / FLIGHT_SECONDS);
      from.set(0, PIVOT.y - down, PIVOT.z);
      view.position.lerpVectors(from, LANDS, part);
      view.position.y += HIGH * arc(part);
      // Not through the bell, but around it.
      view.position.z += NEAR * arc(part);
      view.rotation.set(0, -0.25, -part * Math.PI * 2);
    },
  };
}
