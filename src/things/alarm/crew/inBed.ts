import { Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { arc, smooth } from '../../../core/curves.ts';
import type { BEDS } from '../places.ts';
import {
  between,
  both,
  LEG,
  leaning,
  type Moment,
  type Pose,
  type Show,
  turnedTo,
  UP,
} from './pose.ts';

/** On his back, his head on the pillow, his hips are so high, and when he sits in his bed. */
const LIES = { high: 0.7, sits: 0.62, aside: 0.164 };
/** In front of his bed he lands on his belly, his head is on the side of the pillow. */
const LANDS = { high: 0.16, aside: 0.32 };
const A_QUARTER = Math.PI / 2;
/** All of these in seconds. */
const TIMES = { hops: 0.4, flies: 0.44, rises: 0.4, lies: 0.7 };

const lyingOn = (side: number, front: Vector3, across: number): Quaternion =>
  new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(new Vector3(0, 0, across), new Vector3(side, 0, 0), front),
  );

/** Everything between his sleep and his first step. */
export function createBedPoses({ x: bedX, z: bedZ, side }: (typeof BEDS)[number]) {
  const onBack = lyingOn(side, UP, side);
  const onBelly = lyingOn(side, new Vector3(0, -1, 0), -side);
  /** In his bed he looks at his feet. */
  const sitting = new Quaternion().setFromAxisAngle(UP, -side * A_QUARTER);
  const inBed = new Vector3(bedX + side * LIES.aside, LIES.high, bedZ);
  const from = new Vector3();
  const to = new Vector3();
  const standAt = ({ x, y, z }: Moment, out: Vector3) => out.set(x, y + LEG.hip, z);
  const fallAt = ({ x, y, z }: Moment, out: Vector3) =>
    out.set(x + side * LANDS.aside, y + LANDS.high, z);

  /** Bolt upright, both arms in the air. */
  function shootUp(pose: Pose, age: number): void {
    const up = between(0, 0.2, age);
    const over = Math.sin(Math.min(1, age / 0.45) * Math.PI) * 0.2;
    pose.hips.copy(inBed);
    pose.hips.y += (LIES.sits - LIES.high) * up + 0.32 * arc(Math.min(1, age / 0.36));
    pose.turned.slerpQuaternions(onBack, sitting, up).multiply(leaning(over));
    const throws = up * (1 - between(0.34, 0.5, age));
    both(pose, { arm: 0.5 + 2 * throws, out: 0.2 + 0.5 * throws, thigh: A_QUARTER * up });
  }

  return {
    sleeps({ hips, turned, head }, { now }) {
      hips.copy(inBed);
      turned.copy(onBack);
      head.look = (0.95 + 0.1 * Math.sin(now * 0.5 + side)) * side;
    },
    // He looks around and takes his helmet.
    'sits up'(pose, { age }) {
      shootUp(pose, age);
      const takes = between(0.62, 0.78, age);
      pose.right.arm += 2.2 * takes;
      pose.right.out += 0.25 * takes;
      const looks = between(0.36, 0.42, age) * (1 - takes);
      pose.head.look = 0.8 * Math.sin((age - 0.36) * 11) * looks;
    },
    // The sock is on his face. He takes it off with two fingers, holds it far away and throws it over his shoulder.
    'takes off'(pose, { age }) {
      shootUp(pose, age);
      const { left, head } = pose;
      const takes = between(0.5, 0.64, age);
      const away = between(0.76, 0.96, age);
      const flings = between(1.26, 1.44, age);
      left.arm += (2.4 - left.arm) * takes + 2 * flings;
      // Out of the bed, to the camera.
      left.out += (-0.2 - left.out) * takes + 1.65 * away - 1.1 * flings;
      head.look = -0.45 * away * (1 - flings);
      head.nod = -0.2 * away;
    },
    'hops out'(pose, moment) {
      const part = Math.min(1, moment.age / TIMES.hops);
      const high = arc(part);
      from.copy(inBed).setY(LIES.sits);
      standAt(moment, to).y -= 0.09 * Math.sin(Math.PI * between(0.6, 1, part));
      pose.hips.lerpVectors(from, to, part).y += 0.42 * high;
      pose.turned.copy(turnedTo(moment.turn));
      const thigh = A_QUARTER * (1 - between(0.35, 1, part)) + 0.25 * high;
      both(pose, { arm: 1.6 * high, out: 0.1 + 0.7 * high, thigh, knee: 0.9 * high });
    },
    // He shoots up, rolls over the edge of the bed and lands on his belly.
    tumbles(pose, moment) {
      const { left, right, hips, turned } = pose;
      const { age, now } = moment;
      const part = Math.min(1, age / TIMES.flies);
      const lies = Math.max(0, age - TIMES.flies);
      fallAt(moment, to).y += 0.1 * Math.abs(Math.sin(lies * 16)) * Math.exp(-lies * 14);
      hips.lerpVectors(inBed, to, smooth(part)).y += 0.95 * arc(part);
      turned.slerpQuaternions(onBack, onBelly, between(0.2, 1, part));
      const kicks = Math.sin(now * 34) * (1 - between(0.44, 0.6, age));
      both(pose, { arm: 2.7, knee: 0.4 * Math.abs(kicks) });
      Object.assign(left, { out: 0.5 + 0.35 * kicks, thigh: 0.5 * kicks });
      Object.assign(right, { out: 0.5 - 0.35 * kicks, thigh: -0.5 * kicks });
    },
    'gets up'(pose, moment) {
      const part = Math.min(1, moment.age / TIMES.rises);
      const up = smooth(part);
      pose.hips.lerpVectors(fallAt(moment, from), standAt(moment, to), up);
      pose.turned.slerpQuaternions(onBelly, turnedTo(moment.turn), up);
      const crouch = Math.sin(Math.PI * part);
      both(pose, { arm: 0.3 + 2.4 * (1 - up), out: 0.3 });
      Object.assign(pose.left, { thigh: 1.3 * crouch, knee: 1.5 * crouch });
      Object.assign(pose.right, { thigh: 0.7 * crouch, knee: 1.7 * crouch });
    },
    'lies down'(pose, moment) {
      const part = Math.min(1, moment.age / TIMES.lies);
      const high = arc(part);
      pose.hips.lerpVectors(standAt(moment, from), inBed, smooth(part)).y += 0.45 * high;
      pose.turned.slerpQuaternions(turnedTo(moment.turn), onBack, smooth(part * 1.15));
      both(pose, { arm: 1.5 * high, out: 0.8 * high, thigh: 0.8 * high });
    },
  } satisfies Record<string, Show>;
}
