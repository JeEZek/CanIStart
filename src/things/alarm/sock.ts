import { Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import type { Alarm } from './logic.ts';
import { PIVOT } from './places.ts';
import { PULLS, SOCK } from './slip.ts';

const FLIGHT_SECONDS = 1.25;
const HIGH = 3;
const NEAR = 2.5;
/** At the end it hangs by its edge and gets longer. */
const STRETCH = 0.12;
/** From its zero point down to its sole. */
const LONG = 1.6;
const LANDS = new Vector3(2.5, 0.46, 1.8);
const AHEAD = new Vector3(0, 0, 1);
/** So high its leg is when it lies there, and between these places something can stand on it. */
const LEG = { high: 0.86, from: 2.1, to: 3.7 };
/** It lies on its heel in the grass, the toes up. */
const LIES = new Quaternion().setFromRotationMatrix(
  new Matrix4().makeBasis(new Vector3(0, 1, 0), new Vector3(-1, 0, 0), new Vector3(0, 0, 1)),
);

/** The sock slips out of the bell, flies in a high arc and falls into the grass. */
export function createSock(model: Model) {
  const { sock } = model.parts(['sock']);
  const from = new Vector3();
  const turned = new Quaternion();
  const spin = new Quaternion();
  let isFree = false;

  function hang({ pulls, shown, speed }: Alarm, angle: number, now: number, jerk: number) {
    const down = SOCK.tip - LONG + shown * SOCK.way;
    const last = pulls < PULLS ? 0 : 1;
    const tremble = last * Math.sin(now * 40) * 0.05;
    sock.position.set(Math.sin(angle) * down, PIVOT.y - Math.cos(angle) * down, PIVOT.z);
    // Deep in the bell it has no room to lag behind.
    const lag = (Math.sin(now * 2) * 0.03 - speed * 0.1) * shown;
    sock.rotation.set(0, -0.35, angle + lag + tremble);
    sock.scale.set(1 - jerk * 0.12, 1 + jerk * 0.1 + last * STRETCH, 1);
  }

  function fly(since: number) {
    if (!isFree) {
      isFree = true;
      from.copy(sock.position);
      turned.copy(sock.quaternion);
    }
    const part = Math.min(1, since / FLIGHT_SECONDS);
    sock.position.lerpVectors(from, LANDS, part);
    sock.position.y += HIGH * arc(part);
    // Not through the bell, but around it.
    sock.position.z += NEAR * arc(part);
    sock.quaternion.slerpQuaternions(turned, LIES, part);
    sock.quaternion.premultiply(spin.setFromAxisAngle(AHEAD, -part * Math.PI * 2));
    sock.scale.setScalar(1);
  }

  return {
    /** How high one stands on it at this place, `since` the repair. */
    liftAt(x: number, since: number): number {
      const { high, from, to } = LEG;
      const isThere = smooth((since - FLIGHT_SECONDS + 0.2) / 0.3);
      return high * isThere * smooth((x - from) / 0.4) * smooth((to - x) / 0.4);
    },
    /**
     * `angle` is how the bell hangs, `since` counts the seconds after the repair, `jerk` goes from 1
     * to 0 and trembles after every pull.
     */
    draw(alarm: Alarm, angle: number, now: number, since: number, jerk: number) {
      if (since > 0) fly(since);
      else hang(alarm, angle, now, jerk);
    },
  };
}
