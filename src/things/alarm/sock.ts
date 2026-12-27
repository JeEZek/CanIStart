import { CubicBezierCurve3, Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { type Alarm, SOCK } from './logic.ts';
import { fade, seen, type Way } from './spring.ts';

const FLIGHT_SECONDS = 1.25;
/** From its zero point down to its sole. */
const LONG = 1.6;
/** Its toes look a little to the camera. */
const TURN = -0.35;
/** While he pulls, it trembles and gets longer and thinner. */
const STRAIN = { long: 0.13, thin: 0.09, trembles: 0.035, haste: 40 };
/** Only when it is out so far, it can swing as it wants. */
const ROOM = 0.6;
/** It shoots out of the mouth of the bell, and over his head it is so high. */
const SHOOTS = { out: 1.6, high: 7.4 };
const AHEAD = new Vector3(0, 0, 1);
/** How it lies there: its zero point is to the left of its middle and so high, its leg is so high, and so far from its middle something can stand on it. */
const LEG = { left: 0.6, middle: 0.46, high: 0.86, long: 0.8 };
/** So much flatter it is when it hits the ground. */
const SQUASH = 0.2;
/** It lies on its heel in the grass, the toes up. */
const LIES = new Quaternion().setFromRotationMatrix(
  new Matrix4().makeBasis(new Vector3(0, 1, 0), new Vector3(-1, 0, 0), new Vector3(0, 0, 1)),
);

/** The sock slips out of the bell, flies over his head and falls into the grass. */
export function createSock(model: Model) {
  const { bell, sock } = model.parts(['bell', 'sock']);
  // First it leans, then it turns around itself.
  sock.rotation.order = 'XZY';
  const flight = new CubicBezierCurve3();
  const { v0: from, v1: out, v2: over, v3: to } = flight;
  const turned = new Quaternion();
  const spin = new Quaternion();
  let isFree = false;

  function hang(alarm: Alarm, share: number, now: number, jerk: number) {
    const slip = seen(alarm.slip, share);
    const down = SOCK.sole - LONG + slip * SOCK.way;
    sock.position.set(0, -down, 0).applyQuaternion(bell.quaternion).add(bell.position);
    const room = smooth(slip / ROOM);
    const { x, z } = bell.rotation;
    const trembles = Math.sin(now * STRAIN.haste) * STRAIN.trembles * alarm.stretch;
    sock.rotation.set(
      x + (-seen(alarm.sock.z, share) - x) * room,
      TURN,
      z + (seen(alarm.sock.x, share) - z) * room + trembles,
    );
    const strain = alarm.stretch + jerk;
    sock.scale.set(1 - strain * STRAIN.thin, 1 + strain * STRAIN.long, 1 - strain * STRAIN.thin);
  }

  function fly({ lands }: Alarm, since: number) {
    if (!isFree) {
      isFree = true;
      from.copy(sock.position);
      out.set(0, -SHOOTS.out, 0).applyQuaternion(bell.quaternion).add(from);
      to.set(lands.x - LEG.left, lands.y + LEG.middle, lands.z);
      over.set(to.x, SHOOTS.high, to.z);
      turned.copy(sock.quaternion);
    }
    const part = Math.min(1, since / FLIGHT_SECONDS);
    flight.getPoint(part, sock.position);
    sock.quaternion.slerpQuaternions(turned, LIES, part);
    sock.quaternion.premultiply(spin.setFromAxisAngle(AHEAD, -part * Math.PI * 2));
    const flat = part < 1 ? 0 : fade(since - FLIGHT_SECONDS) * SQUASH;
    sock.scale.set(1 - flat, 1, 1 + flat);
  }

  return {
    /** How high one stands on it at this place, `since` the repair. */
    liftAt({ x, z }: Way, since: number): number {
      const away = Math.hypot(x - to.x - LEG.left, z - to.z);
      const isThere = smooth((since - FLIGHT_SECONDS + 0.2) / 0.3);
      return LEG.high * isThere * smooth((LEG.long - away) / 0.4);
    },
    /** `since` counts the seconds after the repair, `jerk` goes from 1 to 0 and trembles after every pull. */
    draw(alarm: Alarm, share: number, now: number, since: number, jerk: number) {
      if (since > 0) fly(alarm, since);
      else hang(alarm, share, now, jerk);
    },
  };
}
