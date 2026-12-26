import { Matrix4, type Mesh, Quaternion, Vector3 } from 'three/webgpu';
import { arc } from '../../core/curves.ts';
import type { Alarm } from './logic.ts';
import { buildSock, SOCK_LONG } from './parts.ts';
import { BED_HEIGHT, BEDS, PIVOT } from './places.ts';
import { SOCK } from './slip.ts';

const FLIGHT_SECONDS = 1.25;
const HIGH = 3;
const NEAR = 2.5;
const BED = BEDS[1];
const LANDS = new Vector3(BED.x + 0.75, BED_HEIGHT + 0.42, BED.z);
const AHEAD = new Vector3(0, 0, 1);
/** It lies on its back like the fireman before, the toes up. */
const LIES = new Quaternion().setFromRotationMatrix(
  new Matrix4().makeBasis(new Vector3(0, 1, 0), new Vector3(1, 0, 0), new Vector3(0, 0, -1)),
);
const LYING_SIZE = 0.9;

interface Sock {
  readonly view: Mesh;
  /** `angle` is how the bell hangs, `since` counts the seconds after the repair. */
  draw(alarm: Alarm, angle: number, since: number): void;
}

/** The sock slips out of the bell, flies in a high arc and takes the free bed. */
export function createSock(): Sock {
  const view = buildSock();
  const from = new Vector3();
  const turned = new Quaternion();
  const spin = new Quaternion();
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
      turned.copy(view.quaternion);
    }
    const part = Math.min(1, since / FLIGHT_SECONDS);
    view.position.lerpVectors(from, LANDS, part);
    view.position.y += HIGH * arc(part);
    // Not through the bell, but around it.
    view.position.z += NEAR * arc(part);
    view.quaternion.slerpQuaternions(turned, LIES, part);
    view.quaternion.premultiply(spin.setFromAxisAngle(AHEAD, -part * Math.PI * 2));
    view.scale.setScalar(1 + (LYING_SIZE - 1) * part);
  }

  return {
    view,
    draw(alarm, angle, since) {
      if (since > 0) fly(since);
      else hang(alarm, angle);
    },
  };
}
