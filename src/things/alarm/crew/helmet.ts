import { type Object3D, Quaternion, Vector3 } from 'three/webgpu';
import { arc, smooth } from '../../../core/curves.ts';
import type { BEDS } from '../places.ts';
import type { Does } from './firemen.ts';

/** It hangs on this post of the bed, seen from its middle, near the head of the sleeper. */
const PEG = { x: 1.05, y: 1.17, z: 0.53, tilt: 0.3 };
/** The first one takes it while he sits in his bed. */
const TAKES = { from: 0.72, seconds: 0.36, high: 0.25 };
/** That of the second one jumps off when he falls out of his bed, turns over and finds his head by itself. */
const JUMPS = { from: 0.44, seconds: 0.55, high: 0.85 };
const GOES_HOME = 0.5;
/** The water carries it up on its top, so high and so fast. */
const RIDES = { high: 1.75, haste: 9, bobs: 0.09, falls: 0.32 };

const AHEAD = new Vector3(0, 0, 1);
const UP = new Vector3(0, 1, 0);
const spin = new Quaternion();

/** What moves a helmet in one picture. */
interface Moment {
  readonly does: Does;
  /** How long he has been doing it, and how long ago the last picture was, in seconds. */
  readonly age: number;
  readonly passed: number;
  readonly now: number;
}

/** The helmet of a fireman: it hangs on his bed, comes to his head, and dances on the water. */
export function createHelmet(
  helmet: Object3D,
  man: Object3D,
  head: Object3D,
  { x, z, side }: (typeof BEDS)[number],
) {
  const isFirst = side < 0;
  const hangsAt = new Vector3(x + side * PEG.x, PEG.y, z + PEG.z);
  const hangs = new Quaternion().setFromAxisAngle(AHEAD, side * PEG.tilt);
  const onHead = helmet.position.clone().sub(head.position).sub(man.position);
  const wornAt = new Vector3();
  const worn = new Quaternion();
  /** How far it is on its way to his head, and how high it is on the water. */
  let wears = 0;
  let rides = 0;

  function wear({ does, age, passed }: Moment): void {
    if (does === 'sleeps' || does === 'lies down' || does === 'takes off')
      wears = Math.max(0, wears - passed / GOES_HOME);
    else if (does === 'sits up')
      wears = Math.min(1, Math.max(0, (age - TAKES.from) / TAKES.seconds));
    else if (does !== 'tumbles' || age > JUMPS.from)
      wears = Math.min(1, wears + passed / JUMPS.seconds);
  }

  return {
    get worn() {
      return wears;
    },
    draw(moment: Moment) {
      wear(moment);
      const { does, age, passed, now } = moment;
      wornAt.copy(onHead).applyMatrix4(head.matrix).applyMatrix4(man.matrix);
      worn.multiplyQuaternions(man.quaternion, head.quaternion);
      const part = smooth(wears);
      helmet.position.lerpVectors(hangsAt, wornAt, part);
      helmet.position.y += arc(wears) * (isFirst ? TAKES.high : JUMPS.high);
      helmet.quaternion.slerpQuaternions(hangs, worn, part);
      if (!isFirst && wears < 1)
        helmet.quaternion.multiply(spin.setFromAxisAngle(AHEAD, wears * Math.PI * 2));
      // On the top of the water it dances and turns around, then it falls down on his head again.
      if (does === 'gets wet') rides = RIDES.high * (1 - Math.exp(-RIDES.haste * age));
      else rides = Math.max(0, rides - (RIDES.high * passed) / RIDES.falls);
      if (rides === 0) return;
      const calm = Math.min(1, rides);
      helmet.position.y += rides + RIDES.bobs * Math.sin(now * 31) * calm;
      helmet.quaternion.multiply(spin.setFromAxisAngle(UP, now * 14 * calm));
    },
  };
}
